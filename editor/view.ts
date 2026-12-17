import {
  Markmap,
  Transformer,
  zoomTransform,
  type INode,
  type IMarkmapJSONOptions
} from './vendor/markmap.js'
import {
  applyFoldState,
  collectFoldState,
  countTree,
  isEmptyTree,
  labelOf,
  searchNodes,
  unfoldAncestors
} from './model.js'
import { buildMarkmapOptions, type ColorScheme } from './options.js'

export interface TreeStats {
  nodes: number
  depth: number
  title: string
}

export interface SearchState {
  query: string
  total: number
  index: number
}

export interface ViewHooks {
  /** Current zoom scale, e.g. 1 for 100%. Fires during animated zoom/pan too. */
  onZoom(scale: number): void
  onStats(stats: TreeStats): void
  onSearch(state: SearchState): void
  onEmpty(empty: boolean): void
  /** A link in a node was clicked; the host opens http(s)/mailto URLs. */
  onLink(url: string): void
}

export interface ViewAppearance {
  scheme: ColorScheme
  foreground: string
}

const ZOOM_EXTENT: [number, number] = [0.1, 8]
const ZOOM_IN = 1.25
const ZOOM_OUT = 0.8
const SEARCH_PADDING = { top: 76, bottom: 56, left: 32, right: 32 }

/**
 * Owns the markmap-view instance: turning Markdown into a tree, keeping folds across live edits,
 * search highlighting/jumping, theme changes and the zoom controls.
 */
export class MarkmapView {
  private readonly transformer = new Transformer()
  private readonly mm: Markmap
  private readonly searchStyle: HTMLStyleElement
  private readonly reducedMotion: boolean
  private readonly scrollForPan: boolean
  private scheme: ColorScheme
  private foreground: string
  private frontmatter?: Partial<IMarkmapJSONOptions>
  private query = ''
  private matches: INode[] = []
  private matchIndex = -1
  private empty = true
  private zoomFrame = 0
  private focusToken = 0

  constructor(
    private readonly svg: SVGSVGElement,
    private readonly hooks: ViewHooks,
    appearance: ViewAppearance
  ) {
    this.scheme = appearance.scheme
    this.foreground = appearance.foreground
    this.reducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    // Match markmap's own default: on macOS, scrolling pans and pinch / Ctrl+scroll zooms.
    this.scrollForPan =
      typeof navigator !== 'undefined' && /Macintosh/i.test(navigator.userAgent)

    const { options } = this.optionsFor(undefined)
    this.mm = new Markmap(svg, options)
    this.mm.zoom
      .scaleExtent(ZOOM_EXTENT)
      .on('zoom.indicator', (event) => this.handleZoom(event.transform.k))
    this.mm.svg.call(this.mm.zoom)

    this.searchStyle = document.createElement('style')
    this.searchStyle.setAttribute('data-markmap-search', '')
    document.head.append(this.searchStyle)

    svg.addEventListener('click', this.handleClick)
    hooks.onZoom(1)
  }

  private optionsFor(frontmatter: Partial<IMarkmapJSONOptions> | undefined) {
    return buildMarkmapOptions({
      frontmatter,
      scheme: this.scheme,
      foreground: this.foreground,
      reducedMotion: this.reducedMotion,
      scrollForPan: this.scrollForPan
    })
  }

  /** Transform and render a Markdown document. Keeps folds of branches that still exist. */
  async setMarkdown(markdown: string): Promise<void> {
    const result = this.transformer.transform(markdown)
    const frontmatter = result.frontmatter?.markmap
    this.frontmatter = frontmatter
    if (isEmptyTree(result.root)) {
      this.clear()
      return
    }

    this.empty = false
    this.hooks.onEmpty(false)
    this.hooks.onStats({
      ...countTree(result.root),
      title: result.frontmatter?.title?.trim() || labelOf(result.root) || 'Mindmap'
    })

    const { options, initialExpandLevel } = this.optionsFor(frontmatter)
    const saved = this.mm.state.data ? collectFoldState(this.mm.state.data) : new Map()
    applyFoldState(result.root, saved, initialExpandLevel)
    this.mm.setOptions(options)
    await this.mm.setData(result.root)
    await this.mm.fit()
    await this.restoreSearch()
  }

  /** Re-derive palette and colors after Orca switches between light and dark themes. */
  async setTheme(scheme: ColorScheme, foreground: string): Promise<void> {
    if (scheme === this.scheme && foreground === this.foreground) {
      return
    }
    this.scheme = scheme
    this.foreground = foreground
    if (this.empty || !this.mm.state.data) {
      return
    }
    const { options } = this.optionsFor(this.frontmatter)
    this.mm.setOptions(options)
    await this.mm.renderData()
  }

  // ── Search ────────────────────────────────────────────────────────────────

  get searchQuery(): string {
    return this.query
  }

  /** Show all matches for `query` and jump to the first one, unfolding ancestors if needed. */
  async search(query: string): Promise<void> {
    const next = query.trim()
    this.query = next
    if (!next) {
      await this.clearSearchVisuals()
      return
    }
    const root = this.mm.state.data
    this.matches = root ? searchNodes(root, next) : []
    this.matchIndex = this.matches.length ? 0 : -1
    this.applySearchStyle()
    this.emitSearch()
    if (this.matchIndex >= 0) {
      await this.focusMatch(this.matches[this.matchIndex])
    }
  }

  async stepSearch(delta: number): Promise<void> {
    if (!this.query || this.matches.length === 0) {
      return
    }
    this.matchIndex = (this.matchIndex + delta + this.matches.length) % this.matches.length
    this.applySearchStyle()
    this.emitSearch()
    await this.focusMatch(this.matches[this.matchIndex])
  }

  async clearSearch(): Promise<void> {
    this.query = ''
    this.matches = []
    this.matchIndex = -1
    await this.clearSearchVisuals()
  }

  private async clearSearchVisuals(): Promise<void> {
    this.focusToken += 1
    this.searchStyle.textContent = ''
    this.emitSearch()
    if (this.empty || !this.mm.state.data) {
      this.mm.state.highlight = undefined
      return
    }
    if (this.mm.state.highlight) {
      await this.mm.setHighlight(null)
    }
  }

  private emitSearch(): void {
    this.hooks.onSearch({ query: this.query, total: this.matches.length, index: this.matchIndex })
  }

  /** Re-run the active search against a newly rendered tree (after a live edit or theme change). */
  private async restoreSearch(): Promise<void> {
    if (!this.query) {
      this.matches = []
      this.matchIndex = -1
      this.searchStyle.textContent = ''
      this.emitSearch()
      if (this.mm.state.highlight) {
        await this.mm.setHighlight(null)
      }
      return
    }
    this.focusToken += 1
    const root = this.mm.state.data
    this.matches = root ? searchNodes(root, this.query) : []
    if (this.matchIndex >= this.matches.length) {
      this.matchIndex = this.matches.length - 1
    }
    if (this.matchIndex < 0) {
      this.matchIndex = this.matches.length ? 0 : -1
    }
    this.applySearchStyle()
    this.emitSearch()
    if (this.matchIndex < 0) {
      await this.mm.setHighlight(null)
      return
    }
    const current = this.matches[this.matchIndex]
    if (root && unfoldAncestors(root, current)) {
      this.mm.state.highlight = current
      await this.mm.renderData()
    } else {
      await this.mm.setHighlight(current)
    }
  }

  private applySearchStyle(): void {
    const rules: string[] = []
    const selector = (path: string): string =>
      `.mm-app .markmap-node[data-path="${path}"] .markmap-foreign > div > div`
    for (let i = 0; i < this.matches.length; i += 1) {
      if (i === this.matchIndex) {
        continue
      }
      rules.push(
        `${selector(this.matches[i].state.path)} { background: var(--mm-search-bg); border-radius: 4px; box-shadow: 0 0 0 1px var(--mm-search-ring); }`
      )
    }
    const current = this.matchIndex >= 0 ? this.matches[this.matchIndex] : undefined
    if (current) {
      rules.push(
        `${selector(current.state.path)} { background: var(--mm-search-current-bg); border-radius: 4px; box-shadow: 0 0 0 1.5px var(--mm-search-current-ring); }`
      )
    }
    this.searchStyle.textContent = rules.join('\n')
  }

  private async focusMatch(node: INode): Promise<void> {
    const root = this.mm.state.data
    if (!root) {
      return
    }
    const token = ++this.focusToken
    if (unfoldAncestors(root, node)) {
      // Let the same render draw the highlight so a folded target animates in once.
      this.mm.state.highlight = node
      await this.mm.renderData()
    } else {
      await this.mm.setHighlight(node)
    }
    if (token !== this.focusToken) {
      return
    }
    try {
      await this.mm.centerNode(node, SEARCH_PADDING)
    } catch {
      // A newer jump interrupted this pan; the latest result wins.
    }
  }

  // ── Folding ───────────────────────────────────────────────────────────────

  private walk(node: INode, depth: number, visit: (node: INode, depth: number) => void): void {
    visit(node, depth)
    for (const child of node.children ?? []) {
      this.walk(child, depth + 1, visit)
    }
  }

  /** Unfold every branch. */
  async expandAll(): Promise<void> {
    const root = this.mm.state.data
    if (!root) {
      return
    }
    let changed = false
    this.walk(root, 1, (node) => {
      if (node.children?.length && node.payload?.fold) {
        node.payload = { ...node.payload, fold: 0 }
        changed = true
      }
    })
    if (!changed) {
      return
    }
    await this.mm.renderData()
    await this.mm.fit()
  }

  /** Fold every branch below the first level, leaving the root and its main branches visible. */
  async collapseToFirstLevel(): Promise<void> {
    const root = this.mm.state.data
    if (!root) {
      return
    }
    if (root.payload?.fold) {
      root.payload = { ...root.payload, fold: 0 }
    }
    this.walk(root, 1, (node, depth) => {
      if (depth >= 2 && node.children?.length && !node.payload?.fold) {
        node.payload = { ...node.payload, fold: 1 }
      }
    })
    await this.mm.renderData()
    await this.mm.fit()
  }

  // ── Zoom ──────────────────────────────────────────────────────────────────

  zoomIn(): void {
    const { k } = zoomTransform(this.svg)
    if (k < ZOOM_EXTENT[1] - 0.001) {
      void this.mm.rescale(Math.min(ZOOM_IN, ZOOM_EXTENT[1] / k))
    }
  }

  zoomOut(): void {
    const { k } = zoomTransform(this.svg)
    if (k > ZOOM_EXTENT[0] + 0.001) {
      void this.mm.rescale(Math.max(ZOOM_OUT, ZOOM_EXTENT[0] / k))
    }
  }

  /** Scale back to 100% around the viewport center. */
  resetZoom(): void {
    const { k } = zoomTransform(this.svg)
    if (Math.abs(k - 1) > 0.005) {
      void this.mm.rescale(1 / k)
    }
  }

  fit(): void {
    void this.mm.fit()
  }

  // ── Host event handlers ───────────────────────────────────────────────────

  private readonly handleZoom = (k: number): void => {
    if (typeof k !== 'number') {
      return
    }
    cancelAnimationFrame(this.zoomFrame)
    this.zoomFrame = requestAnimationFrame(() => this.hooks.onZoom(k))
  }

  private readonly handleClick = (event: MouseEvent): void => {
    const target = event.target as Element | null
    const anchor =
      target && typeof target.closest === 'function' ? target.closest('a[href]') : null
    if (!anchor || !this.svg.contains(anchor)) {
      return
    }
    const href = anchor.getAttribute('href') ?? ''
    event.preventDefault()
    event.stopPropagation()
    if (/^(https?:|mailto:)/i.test(href)) {
      this.hooks.onLink(href)
    }
  }

  private clear(): void {
    this.empty = true
    this.mm.state.data = undefined
    this.mm.state.highlight = undefined
    this.frontmatter = undefined
    this.query = ''
    this.matches = []
    this.matchIndex = -1
    this.searchStyle.textContent = ''
    this.emitSearch()
    this.hooks.onEmpty(true)
  }
}
