import {
  Markmap,
  Transformer,
  zoomTransform,
  type INode,
  type IMarkmapJSONOptions
} from './vendor/markmap.js'
import {
  applyExpandLevel,
  applyFoldState,
  branchMarkdown,
  collectFoldState,
  countTree,
  diffTrees,
  headingPath,
  isEmptyTree,
  labelOf,
  ROOT_INDEX,
  searchNodes,
  unfoldAncestors,
  type ExpandLevel,
  type TreeDiff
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
  /** The active expand-level selection changed (toolbar, number keys, manual fold or search). */
  onLevel(level: ExpandLevel | null): void
  /** A node was right-clicked (or null to close the menu). Coordinates are viewport pixels. */
  onNodeMenu(node: INode | null, x?: number, y?: number): void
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
  private markdown = ''
  private title = 'Mindmap'
  private activeLevel: ExpandLevel | null = null
  private readonly diffStyle: HTMLStyleElement
  private diffTimer = 0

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

    this.diffStyle = document.createElement('style')
    this.diffStyle.setAttribute('data-markmap-diff', '')
    document.head.append(this.diffStyle)

    svg.addEventListener('click', this.handleClick)
    svg.addEventListener('contextmenu', this.handleContextMenu)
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
    this.hooks.onNodeMenu(null)
    const result = this.transformer.transform(markdown)
    const frontmatter = result.frontmatter?.markmap
    this.frontmatter = frontmatter
    if (isEmptyTree(result.root)) {
      this.clear()
      return
    }
    this.markdown = markdown

    this.empty = false
    this.hooks.onEmpty(false)
    const title = result.frontmatter?.title?.trim() || labelOf(result.root) || 'Mindmap'
    this.title = title
    this.hooks.onStats({ ...countTree(result.root), title })

    const previous = this.mm.state.data
    const diff = previous ? diffTrees(previous, result.root) : null
    this.setActiveLevel(null)
    const { options, initialExpandLevel } = this.optionsFor(frontmatter)
    const saved = previous ? collectFoldState(previous) : new Map()
    applyFoldState(result.root, saved, initialExpandLevel)
    this.mm.setOptions(options)
    await this.mm.setData(result.root)
    await this.mm.fit()
    if (diff) {
      this.showDiffPulse(diff)
    }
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

  // ── Diff pulse ────────────────────────────────────────────────────────────

  private indexedStatePaths(root: INode): Map<string, string> {
    const paths = new Map<string, string>()
    const visit = (node: INode, indexPath: string): void => {
      if (node.state?.path) {
        paths.set(indexPath, node.state.path)
      }
      ;(node.children ?? []).forEach((child, index) => visit(child, `${indexPath}.${index}`))
    }
    visit(root, ROOT_INDEX)
    return paths
  }

  /** Briefly tint nodes that appeared or changed in the latest document update. */
  private showDiffPulse(diff: TreeDiff): void {
    window.clearTimeout(this.diffTimer)
    this.diffStyle.textContent = ''
    const root = this.mm.state.data
    if (!root || (diff.added.length === 0 && diff.modified.length === 0)) {
      return
    }
    const paths = this.indexedStatePaths(root)
    const rules: string[] = []
    const selector = (statePath: string): string =>
      `.mm-app .markmap-node[data-path="${statePath}"] .markmap-foreign > div > div`
    const addRules = (indexPaths: string[], kind: 'added' | 'modified'): void => {
      for (const indexPath of indexPaths) {
        const statePath = paths.get(indexPath)
        if (!statePath) {
          continue
        }
        if (this.reducedMotion) {
          rules.push(
            `${selector(statePath)} { background-color: var(--mm-diff-${kind}); box-shadow: 0 0 0 2px var(--mm-diff-${kind}-ring); border-radius: 4px; }`
          )
        } else {
          rules.push(
            `${selector(statePath)} { animation: mm-diff-${kind} 4200ms ease-out; border-radius: 4px; }`
          )
        }
      }
    }
    addRules(diff.added, 'added')
    addRules(diff.modified, 'modified')
    this.diffStyle.textContent = rules.join('\n')
    if (rules.length) {
      this.diffTimer = window.setTimeout(() => {
        this.diffStyle.textContent = ''
      }, 4400)
    }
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
      this.setActiveLevel(null)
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

  private setActiveLevel(level: ExpandLevel | null): void {
    if (this.activeLevel === level) {
      return
    }
    this.activeLevel = level
    this.hooks.onLevel(level)
  }

  /**
   * Show `level` branch levels below the root (1 keeps the root and first-level branches visible,
   * 2 adds grandchildren, 3 adds great-grandchildren) or 'all' to unfold everything.
   */
  async setExpandLevel(level: ExpandLevel): Promise<void> {
    const root = this.mm.state.data
    if (!root) {
      return
    }
    applyExpandLevel(root, level)
    this.setActiveLevel(level)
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

  // ── Copy & export helpers ─────────────────────────────────────────────────

  /** Original Markdown source for a node and its descendants. */
  branchMarkdown(node: INode): string {
    return branchMarkdown(node, this.markdown)
  }

  /** Heading chain from the root to a node, joined with " > ". */
  headingPath(node: INode): string {
    const root = this.mm.state.data
    return root ? headingPath(root, node) : labelOf(node)
  }

  exportState(): {
    bounds: { x1: number; y1: number; x2: number; y2: number }
    title: string
  } | null {
    if (this.empty || !this.mm.state.data) {
      return null
    }
    return { bounds: { ...this.mm.state.rect }, title: this.title }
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
    if (anchor && this.svg.contains(anchor)) {
      const href = anchor.getAttribute('href') ?? ''
      event.preventDefault()
      event.stopPropagation()
      if (/^(https?:|mailto:)/i.test(href)) {
        this.hooks.onLink(href)
      }
      return
    }
    // A manual fold/unfold leaves the tree in a state the level buttons no longer describe.
    const circle =
      target && typeof target.closest === 'function' ? target.closest('g.markmap-node > circle') : null
    if (circle && this.svg.contains(circle)) {
      this.setActiveLevel(null)
    }
  }

  private readonly handleContextMenu = (event: MouseEvent): void => {
    const target = event.target as Element | null
    const group =
      target && typeof target.closest === 'function' ? target.closest('g.markmap-node') : null
    if (!group || !this.svg.contains(group)) {
      return
    }
    const data = (group as unknown as { __data__?: INode }).__data__
    if (!data || !data.state) {
      return
    }
    event.preventDefault()
    this.hooks.onNodeMenu(data, event.clientX, event.clientY)
  }

  private clear(): void {
    this.empty = true
    this.mm.state.data = undefined
    this.mm.state.highlight = undefined
    this.frontmatter = undefined
    this.markdown = ''
    this.title = 'Mindmap'
    this.query = ''
    this.matches = []
    this.matchIndex = -1
    this.searchStyle.textContent = ''
    window.clearTimeout(this.diffTimer)
    this.diffStyle.textContent = ''
    this.setActiveLevel(null)
    this.emitSearch()
    this.hooks.onNodeMenu(null)
    this.hooks.onEmpty(true)
  }
}
