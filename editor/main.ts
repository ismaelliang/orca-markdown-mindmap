import { start } from './sync'
import { createT } from './i18n'
import { STYLES } from './styles'
import { MarkmapView, type SearchState, type TreeStats, type ViewHooks } from './view'
import type { ColorScheme } from './options'
import { buildExportSvg, exportFileName, svgToPngBlob } from './export'
import type { ExpandLevel } from './model'
import type { INode } from './vendor/markmap.js'

const ICONS = {
  brand:
    '<circle cx="5.2" cy="12" r="2.2"/><circle cx="18.8" cy="7" r="2.2"/><circle cx="18.8" cy="17" r="2.2"/>' +
    '<path d="M7.4 12h2.6a2 2 0 0 0 2-2V9a2 2 0 0 1 2-2h2.6"/><path d="M10 12a2 2 0 0 1 2 2v1a2 2 0 0 0 2 2h2.6"/>',
  warning:
    '<path d="M10.3 3.9 2.6 17.1A2 2 0 0 0 4.3 20h15.4a2 2 0 0 0 1.7-2.9L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  chevronUp: '<path d="m6 15 6-6 6 6"/>',
  chevronDown: '<path d="m6 9 6 6 6-6"/>',
  close: '<path d="M6 6l12 12"/><path d="M18 6 6 18"/>',
  zoomIn:
    '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/><path d="M11 8v6"/><path d="M8 11h6"/>',
  zoomOut: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/><path d="M8 11h6"/>',
  fit:
    '<path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/>' +
    '<path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/>',
  download: '<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/>',
  image:
    '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="1.5"/><path d="m21 15-4.5-4.5L6 21"/>',
  code: '<path d="m8 6-6 6 6 6"/><path d="m16 6 6 6-6 6"/>',
  copy:
    '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  listTree:
    '<path d="M21 12h-8"/><path d="M21 6H8"/><path d="M21 18h-8"/><path d="M3 6v4c0 1.1.9 2 2 2h3"/><path d="M3 10v6c0 1.1.9 2 2 2h3"/>'
} as const

type IconName = keyof typeof ICONS

function iconMarkup(name: IconName): string {
  return (
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" ' +
    `stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICONS[name]}</svg>`
  )
}

const SHELL_TEMPLATE = `
<div class="mm-stage">
  <svg class="mm-svg" data-ref="svg" role="group"></svg>
</div>
<div class="mm-chip" data-ref="chip">
  <span class="mm-chip-icon">${iconMarkup('brand')}</span>
  <span class="mm-chip-title" data-ref="chipTitle"></span>
  <span class="mm-chip-sep" aria-hidden="true">·</span>
  <span class="mm-chip-stats" data-ref="chipStats"></span>
</div>
<div class="mm-toolbar" data-ref="toolbar" role="toolbar">
  <button class="mm-btn" data-ref="searchOpen" type="button">${iconMarkup('search')}</button>
  <div class="mm-search" data-ref="searchBox" role="search" hidden>
    <input class="mm-search-input" data-ref="searchInput" type="text" spellcheck="false" autocomplete="off" autocapitalize="off" />
    <span class="mm-search-count" data-ref="searchCount" aria-live="polite"></span>
    <button class="mm-btn" data-ref="searchPrev" type="button">${iconMarkup('chevronUp')}</button>
    <button class="mm-btn" data-ref="searchNext" type="button">${iconMarkup('chevronDown')}</button>
    <button class="mm-btn" data-ref="searchClose" type="button">${iconMarkup('close')}</button>
  </div>
  <span class="mm-sep" aria-hidden="true"></span>
  <div class="mm-levels" data-ref="levels" role="group">
    <button class="mm-level" data-ref="level1" type="button">1</button>
    <button class="mm-level" data-ref="level2" type="button">2</button>
    <button class="mm-level" data-ref="level3" type="button">3</button>
    <button class="mm-level mm-level-all" data-ref="levelAll" type="button"></button>
  </div>
  <span class="mm-sep" aria-hidden="true"></span>
  <button class="mm-btn" data-ref="zoomOut" type="button">${iconMarkup('zoomOut')}</button>
  <button class="mm-btn mm-zoom" data-ref="zoomReset" type="button"><span data-ref="zoomLabel">100%</span></button>
  <button class="mm-btn" data-ref="zoomIn" type="button">${iconMarkup('zoomIn')}</button>
  <button class="mm-btn" data-ref="fit" type="button">${iconMarkup('fit')}</button>
  <span class="mm-sep" aria-hidden="true"></span>
  <button class="mm-btn" data-ref="exportOpen" type="button" aria-haspopup="menu" aria-expanded="false">${iconMarkup('download')}</button>
</div>
<div class="mm-menu mm-export-menu" data-ref="exportMenu" role="menu" hidden>
  <button class="mm-menu-item" data-ref="exportPng" type="button" role="menuitem">${iconMarkup('image')}<span data-ref="exportPngLabel"></span></button>
  <button class="mm-menu-item" data-ref="exportSvg" type="button" role="menuitem">${iconMarkup('code')}<span data-ref="exportSvgLabel"></span></button>
</div>
<div class="mm-hint" data-ref="hint"></div>
<div class="mm-menu mm-node-menu" data-ref="nodeMenu" role="menu" hidden>
  <button class="mm-menu-item" data-ref="copyBranch" type="button" role="menuitem">${iconMarkup('copy')}<span data-ref="copyBranchLabel"></span></button>
  <button class="mm-menu-item" data-ref="copyPath" type="button" role="menuitem">${iconMarkup('listTree')}<span data-ref="copyPathLabel"></span></button>
</div>
<div class="mm-toast" data-ref="toast" role="status" aria-live="polite" hidden></div>
<div class="mm-overlay mm-empty" data-ref="empty" role="status">
  <div class="mm-card">
    <div class="mm-card-icon">${iconMarkup('brand')}</div>
    <h2 data-ref="emptyTitle"></h2>
    <p data-ref="emptyBody"></p>
    <p class="mm-sample-label" data-ref="emptySampleLabel"></p>
    <pre class="mm-sample" data-ref="emptySample"></pre>
  </div>
</div>
<div class="mm-overlay mm-error" data-ref="error" role="alert">
  <div class="mm-card is-error">
    <div class="mm-card-icon">${iconMarkup('warning')}</div>
    <h2 data-ref="errorTitle"></h2>
    <p data-ref="errorBody"></p>
    <p class="mm-error-detail" data-ref="errorDetail"></p>
  </div>
</div>
`

let stylesInjected = false

function ensureStyles(): void {
  if (stylesInjected) {
    return
  }
  stylesInjected = true
  const style = document.createElement('style')
  style.setAttribute('data-markmap-styles', '')
  style.textContent = STYLES
  document.head.append(style)

  const katex = document.createElement('link')
  katex.rel = 'stylesheet'
  katex.href = new URL('./vendor/katex/katex.min.css', import.meta.url).href
  katex.setAttribute('data-markmap-katex', '')
  document.head.append(katex)
}

function currentScheme(): ColorScheme {
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light'
}

/** Resolve one of Orca's CSS variables to a concrete color that SVG attributes accept. */
function readCssColor(variable: string, fallback: string): string {
  const probe = document.createElement('span')
  probe.style.cssText = `position:absolute;visibility:hidden;pointer-events:none;color:var(${variable})`
  document.body.append(probe)
  const color = getComputedStyle(probe).color
  probe.remove()
  return color || fallback
}

function foregroundFallback(scheme: ColorScheme): string {
  return scheme === 'dark' ? '#e6edf3' : '#1f2328'
}

function labelButton(button: HTMLButtonElement, label: string): void {
  button.title = label
  button.setAttribute('aria-label', label)
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

let katexExportCss: Promise<string> | null = null

/**
 * KaTeX stylesheet with its WOFF2 fonts inlined as data URLs, so exported SVG/PNG files keep
 * proper math rendering when math nodes are present. Fetched once and cached.
 */
function loadKatexExportCss(): Promise<string> {
  const href = new URL('./vendor/katex/katex.min.css', import.meta.url).href
  return (async () => {
    const response = await fetch(href)
    if (!response.ok) {
      return ''
    }
    let css = await response.text()
    const fontPattern = /url\((['"]?)(fonts\/[^)'"]+\.woff2)\1\)/g
    const names = Array.from(new Set(Array.from(css.matchAll(fontPattern), (match) => match[2])))
    const embedded = new Map<string, string>()
    await Promise.all(
      names.map(async (relative) => {
        const font = await fetch(new URL(relative, href).href)
        if (!font.ok) {
          return
        }
        const bytes = new Uint8Array(await font.arrayBuffer())
        let binary = ''
        for (let offset = 0; offset < bytes.length; offset += 0x8000) {
          binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000))
        }
        embedded.set(relative, `data:font/woff2;base64,${btoa(binary)}`)
      })
    )
    css = css.replace(fontPattern, (match, _quote: string, relative: string) => {
      const data = embedded.get(relative)
      return data ? `url("${data}")` : match
    })
    return css
  })().catch(() => '')
}

/** Copy through the user-gesture fallback; navigator.clipboard is denied in Orca's frames. */
function copyText(text: string): boolean {
  const area = document.createElement('textarea')
  area.value = text
  area.setAttribute('readonly', '')
  area.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;pointer-events:none'
  document.body.append(area)
  area.focus({ preventScroll: true })
  area.select()
  area.setSelectionRange(0, area.value.length)
  let ok = false
  try {
    ok = document.execCommand('copy')
  } catch {
    ok = false
  }
  area.remove()
  return ok
}

async function boot(): Promise<void> {
  ensureStyles()
  // Resolves once Orca sent the theme, locale and first document.
  const doc = await start()
  const t = createT(orca.locale)

  const app = document.createElement('div')
  app.className = 'mm-app'
  app.innerHTML = SHELL_TEMPLATE
  document.body.append(app)

  const $ = <T extends Element>(name: string): T => {
    const node = app.querySelector<T>(`[data-ref="${name}"]`)
    if (!node) {
      throw new Error(`Mindmap editor is missing its "${name}" element`)
    }
    return node
  }
  const el = {
    svg: $<SVGSVGElement>('svg'),
    chipTitle: $<HTMLSpanElement>('chipTitle'),
    chipStats: $<HTMLSpanElement>('chipStats'),
    toolbar: $<HTMLDivElement>('toolbar'),
    searchOpen: $<HTMLButtonElement>('searchOpen'),
    searchBox: $<HTMLDivElement>('searchBox'),
    searchInput: $<HTMLInputElement>('searchInput'),
    searchCount: $<HTMLSpanElement>('searchCount'),
    searchPrev: $<HTMLButtonElement>('searchPrev'),
    searchNext: $<HTMLButtonElement>('searchNext'),
    searchClose: $<HTMLButtonElement>('searchClose'),
    levels: $<HTMLDivElement>('levels'),
    level1: $<HTMLButtonElement>('level1'),
    level2: $<HTMLButtonElement>('level2'),
    level3: $<HTMLButtonElement>('level3'),
    levelAll: $<HTMLButtonElement>('levelAll'),
    zoomOut: $<HTMLButtonElement>('zoomOut'),
    zoomReset: $<HTMLButtonElement>('zoomReset'),
    zoomLabel: $<HTMLSpanElement>('zoomLabel'),
    zoomIn: $<HTMLButtonElement>('zoomIn'),
    fit: $<HTMLButtonElement>('fit'),
    exportOpen: $<HTMLButtonElement>('exportOpen'),
    exportMenu: $<HTMLDivElement>('exportMenu'),
    exportPng: $<HTMLButtonElement>('exportPng'),
    exportPngLabel: $<HTMLSpanElement>('exportPngLabel'),
    exportSvg: $<HTMLButtonElement>('exportSvg'),
    exportSvgLabel: $<HTMLSpanElement>('exportSvgLabel'),
    hint: $<HTMLDivElement>('hint'),
    nodeMenu: $<HTMLDivElement>('nodeMenu'),
    copyBranch: $<HTMLButtonElement>('copyBranch'),
    copyBranchLabel: $<HTMLSpanElement>('copyBranchLabel'),
    copyPath: $<HTMLButtonElement>('copyPath'),
    copyPathLabel: $<HTMLSpanElement>('copyPathLabel'),
    toast: $<HTMLDivElement>('toast'),
    empty: $<HTMLDivElement>('empty'),
    emptyTitle: $<HTMLHeadingElement>('emptyTitle'),
    emptyBody: $<HTMLParagraphElement>('emptyBody'),
    emptySampleLabel: $<HTMLParagraphElement>('emptySampleLabel'),
    emptySample: $<HTMLPreElement>('emptySample'),
    errorTitle: $<HTMLHeadingElement>('errorTitle'),
    errorBody: $<HTMLParagraphElement>('errorBody'),
    errorDetail: $<HTMLParagraphElement>('errorDetail')
  }

  el.svg.setAttribute('aria-label', t('svgLabel'))
  el.toolbar.setAttribute('aria-label', t('toolbarLabel'))
  el.levels.setAttribute('aria-label', t('toolbarLabel'))
  labelButton(el.searchOpen, t('searchHint'))
  labelButton(el.searchPrev, t('prevMatch'))
  labelButton(el.searchNext, t('nextMatch'))
  labelButton(el.searchClose, t('clearSearch'))
  labelButton(el.level1, t('level1Hint'))
  labelButton(el.level2, t('level2Hint'))
  labelButton(el.level3, t('level3Hint'))
  labelButton(el.levelAll, t('levelAllHint'))
  el.levelAll.textContent = t('levelAllLabel')
  for (const button of [el.level1, el.level2, el.level3, el.levelAll]) {
    button.setAttribute('aria-pressed', 'false')
  }
  labelButton(el.zoomOut, t('zoomOut'))
  labelButton(el.zoomIn, t('zoomIn'))
  labelButton(el.fit, t('fit'))
  labelButton(el.zoomReset, t('zoomReset', { percent: 100 }))
  labelButton(el.exportOpen, t('exportTitle'))
  el.exportPngLabel.textContent = t('exportPng')
  el.exportSvgLabel.textContent = t('exportSvg')
  el.copyBranchLabel.textContent = t('copyBranch')
  el.copyPathLabel.textContent = t('copyPath')
  el.searchInput.placeholder = t('searchPlaceholder')
  el.searchInput.setAttribute('aria-label', t('searchInputLabel'))
  el.hint.textContent = t(/Mac/i.test(navigator.userAgent) ? 'hintMac' : 'hint')
  el.emptyTitle.textContent = t('emptyTitle')
  el.emptyBody.textContent = t('emptyBody')
  el.emptySampleLabel.textContent = t('emptySampleLabel')
  el.emptySample.textContent = t('emptySample')
  el.errorTitle.textContent = t('errorTitle')
  el.errorBody.textContent = t('errorBody')

  const setError = (error: unknown): void => {
    app.classList.add('has-error')
    el.errorDetail.textContent = errorMessage(error)
  }
  const clearError = (): void => {
    app.classList.remove('has-error')
    el.errorDetail.textContent = ''
  }
  const updateSearchCount = (state: SearchState): void => {
    const hasQuery = state.query !== ''
    const noMatches = hasQuery && state.total === 0
    el.searchCount.classList.toggle('is-empty', noMatches)
    el.searchPrev.disabled = !hasQuery || state.total === 0
    el.searchNext.disabled = !hasQuery || state.total === 0
    if (!hasQuery) {
      el.searchCount.textContent = ''
    } else if (noMatches) {
      el.searchCount.textContent = t('noMatches')
    } else {
      el.searchCount.textContent = t('resultCount', {
        current: state.index + 1,
        total: state.total
      })
    }
  }

  let toastTimer = 0
  const showToast = (message: string, duration = 1900): void => {
    el.toast.textContent = message
    el.toast.hidden = false
    window.clearTimeout(toastTimer)
    toastTimer = window.setTimeout(() => {
      el.toast.hidden = true
    }, duration)
  }

  const levelButtons: Array<[ExpandLevel, HTMLButtonElement]> = [
    [1, el.level1],
    [2, el.level2],
    [3, el.level3],
    ['all', el.levelAll]
  ]
  const updateLevelUi = (active: ExpandLevel | null): void => {
    for (const [level, button] of levelButtons) {
      const on = level === active
      button.classList.toggle('is-active', on)
      button.setAttribute('aria-pressed', String(on))
    }
  }

  const scheme = currentScheme()
  // Assigned below, once the DOM wiring exists; hooks may fire while or after the view is built.
  let closeSearch = (): void => {}
  let closeNodeMenu = (): void => {}
  let closeExportMenu = (): void => {}
  let menuNode: INode | null = null
  const hooks: ViewHooks = {
    onZoom(scale: number) {
      const percent = Math.round(scale * 100)
      el.zoomLabel.textContent = `${percent}%`
      labelButton(el.zoomReset, t('zoomReset', { percent }))
    },
    onStats(stats: TreeStats) {
      el.chipTitle.textContent = stats.title
      el.chipTitle.title = stats.title
      el.chipStats.textContent = t('stats', { nodes: stats.nodes, depth: stats.depth })
    },
    onSearch: updateSearchCount,
    onLevel: updateLevelUi,
    onEmpty(empty: boolean) {
      app.classList.toggle('is-empty', empty)
      if (empty) {
        closeSearch()
        closeNodeMenu()
        closeExportMenu()
      }
    },
    onLink(url: string) {
      const shell = orca.shell
      if (shell) {
        void shell.openExternal(url).catch(() => undefined)
      }
    },
    onNodeMenu(node: INode | null, x = 0, y = 0) {
      if (!node) {
        closeNodeMenu()
        return
      }
      closeExportMenu()
      menuNode = node
      el.nodeMenu.hidden = false
      const rect = el.nodeMenu.getBoundingClientRect()
      const left = Math.max(8, Math.min(x, window.innerWidth - rect.width - 8))
      const top = Math.max(8, Math.min(y, window.innerHeight - rect.height - 8))
      el.nodeMenu.style.left = `${left}px`
      el.nodeMenu.style.top = `${top}px`
      el.copyBranch.focus({ preventScroll: true })
    }
  }
  const view = new MarkmapView(el.svg, hooks, {
    scheme,
    foreground: readCssColor('--orca-foreground', foregroundFallback(scheme))
  })

  // ── Search box ────────────────────────────────────────────────────────────
  let searchTimer = 0
  let composing = false
  const openSearch = (): void => {
    if (!el.searchBox.hidden) {
      el.searchInput.focus()
      el.searchInput.select()
      return
    }
    closeNodeMenu()
    closeExportMenu()
    el.searchBox.hidden = false
    el.searchOpen.hidden = true
    app.classList.add('is-searching')
    el.searchInput.focus()
    el.searchInput.select()
  }
  closeSearch = (): void => {
    window.clearTimeout(searchTimer)
    composing = false
    if (el.searchBox.hidden) {
      return
    }
    el.searchBox.hidden = true
    el.searchOpen.hidden = false
    app.classList.remove('is-searching')
    el.searchInput.value = ''
    void view.clearSearch().catch(setError)
    if (
      !app.classList.contains('is-empty') &&
      !app.classList.contains('has-error') &&
      !app.classList.contains('is-searching')
    ) {
      el.searchOpen.focus({ preventScroll: true })
    }
  }
  const scheduleSearch = (): void => {
    window.clearTimeout(searchTimer)
    const value = el.searchInput.value
    searchTimer = window.setTimeout(() => {
      void view.search(value).catch(setError)
    }, 120)
  }

  el.searchOpen.addEventListener('click', openSearch)
  el.searchClose.addEventListener('click', closeSearch)
  // Wait for an IME composition (e.g. Chinese pinyin) to finish before searching its raw text.
  el.searchInput.addEventListener('compositionstart', () => {
    composing = true
  })
  el.searchInput.addEventListener('compositionend', () => {
    composing = false
    scheduleSearch()
  })
  el.searchInput.addEventListener('input', () => {
    if (!composing) {
      scheduleSearch()
    }
  })
  el.searchInput.addEventListener('keydown', (event) => {
    if (event.isComposing) {
      return
    }
    if (event.key === 'Enter') {
      event.preventDefault()
      window.clearTimeout(searchTimer)
      const value = el.searchInput.value.trim()
      if (value !== view.searchQuery) {
        void view.search(value).catch(setError)
      } else {
        void view.stepSearch(event.shiftKey ? -1 : 1).catch(setError)
      }
    } else if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      closeSearch()
    }
  })
  el.searchPrev.addEventListener('click', () => {
    void view.stepSearch(-1).catch(setError)
    el.searchInput.focus()
  })
  el.searchNext.addEventListener('click', () => {
    void view.stepSearch(1).catch(setError)
    el.searchInput.focus()
  })

  // ── Toolbar: levels, zoom, export ─────────────────────────────────────────
  for (const [level, button] of levelButtons) {
    button.addEventListener('click', () => {
      void view.setExpandLevel(level).catch(setError)
    })
  }
  el.zoomOut.addEventListener('click', () => view.zoomOut())
  el.zoomIn.addEventListener('click', () => view.zoomIn())
  el.zoomReset.addEventListener('click', () => view.resetZoom())
  el.fit.addEventListener('click', () => view.fit())

  closeExportMenu = (): void => {
    el.exportMenu.hidden = true
    el.exportOpen.setAttribute('aria-expanded', 'false')
  }
  const exportMap = async (format: 'png' | 'svg'): Promise<void> => {
    closeExportMenu()
    const state = view.exportState()
    if (!state) {
      showToast(t('exportEmpty'))
      return
    }
    const files = orca.files
    if (!files) {
      showToast(t('exportUnavailable'))
      return
    }
    try {
      const schemeNow = currentScheme()
      const background = readCssColor(
        '--orca-background',
        schemeNow === 'dark' ? '#101216' : '#ffffff'
      )
      let extraCss: string | undefined
      if (el.svg.querySelector('.katex')) {
        katexExportCss ??= loadKatexExportCss()
        extraCss = await katexExportCss
      }
      const artifact = buildExportSvg(el.svg, state.bounds, {
        scheme: schemeNow,
        background,
        padding: 28,
        extraCss
      })
      let data: string | ArrayBuffer
      if (format === 'svg') {
        data = artifact.svg
      } else {
        const png = await svgToPngBlob(artifact.svg, artifact.width, artifact.height)
        data = await png.arrayBuffer()
      }
      const saved = await files.saveAs({
        suggestedName: exportFileName(state.title, format),
        mimeType: format === 'svg' ? 'image/svg+xml' : 'image/png',
        data
      })
      if (saved.status === 'saved') {
        showToast(t(format === 'svg' ? 'exportedSvg' : 'exportedPng'))
      } else {
        showToast(t('exportCancelled'))
      }
    } catch {
      showToast(t('exportFailed'))
    }
  }
  el.exportOpen.addEventListener('click', () => {
    const open = el.exportMenu.hidden
    closeNodeMenu()
    if (open) {
      el.exportMenu.hidden = false
      el.exportOpen.setAttribute('aria-expanded', 'true')
      el.exportPng.focus({ preventScroll: true })
    } else {
      closeExportMenu()
    }
  })
  el.exportPng.addEventListener('click', () => {
    void exportMap('png')
  })
  el.exportSvg.addEventListener('click', () => {
    void exportMap('svg')
  })

  // ── Node context menu: copy branch Markdown / heading path ────────────────
  closeNodeMenu = (): void => {
    if (!el.nodeMenu.hidden) {
      el.nodeMenu.hidden = true
    }
    menuNode = null
  }
  el.copyBranch.addEventListener('click', () => {
    const node = menuNode
    if (!node) {
      return
    }
    const ok = copyText(view.branchMarkdown(node))
    closeNodeMenu()
    showToast(t(ok ? 'copiedBranch' : 'copyFailed'))
  })
  el.copyPath.addEventListener('click', () => {
    const node = menuNode
    if (!node) {
      return
    }
    const ok = copyText(view.headingPath(node))
    closeNodeMenu()
    showToast(t(ok ? 'copiedPath' : 'copyFailed'))
  })
  document.addEventListener(
    'pointerdown',
    (event) => {
      const target = event.target as Node | null
      if (!el.nodeMenu.hidden && target && !el.nodeMenu.contains(target)) {
        closeNodeMenu()
      }
      if (
        !el.exportMenu.hidden &&
        target &&
        !el.exportMenu.contains(target) &&
        !el.exportOpen.contains(target)
      ) {
        closeExportMenu()
      }
    },
    true
  )
  window.addEventListener('blur', () => {
    closeNodeMenu()
    closeExportMenu()
  })

  window.addEventListener('keydown', (event) => {
    if (event.defaultPrevented) {
      return
    }
    const target = event.target as HTMLElement | null
    const typing =
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement ||
      (target?.isContentEditable ?? false)
    const mod = event.ctrlKey || event.metaKey
    if (mod && !event.altKey && event.key.toLowerCase() === 'f') {
      event.preventDefault()
      openSearch()
      return
    }
    if (typing || event.altKey) {
      return
    }
    if (event.key === 'Escape') {
      if (!el.nodeMenu.hidden) {
        event.preventDefault()
        closeNodeMenu()
      } else if (!el.exportMenu.hidden) {
        event.preventDefault()
        closeExportMenu()
      } else if (!el.searchBox.hidden) {
        event.preventDefault()
        closeSearch()
      }
      return
    }
    if (mod) {
      return
    }
    switch (event.key) {
      case '+':
      case '=':
        event.preventDefault()
        view.zoomIn()
        break
      case '-':
      case '_':
        event.preventDefault()
        view.zoomOut()
        break
      case '0':
        event.preventDefault()
        view.fit()
        break
      case '/':
        event.preventDefault()
        openSearch()
        break
      case '1':
      case '2':
      case '3':
        event.preventDefault()
        void view.setExpandLevel(Number(event.key) as 1 | 2 | 3).catch(setError)
        break
      case '4':
        event.preventDefault()
        void view.setExpandLevel('all').catch(setError)
        break
      default:
        break
    }
  })

  // ── Document sync: initial render, then live updates from disk or Source ──
  let lastMarkdown = doc.value
  let pending: string | null = null
  let rendering = false
  let renderTimer = 0

  const drain = async (): Promise<void> => {
    if (rendering) {
      return
    }
    rendering = true
    try {
      while (pending !== null) {
        const markdown = pending
        pending = null
        closeNodeMenu()
        closeExportMenu()
        await view.setMarkdown(markdown)
        clearError()
      }
    } catch (error) {
      setError(error)
    } finally {
      rendering = false
    }
  }
  const scheduleRender = (markdown: string): void => {
    pending = markdown
    window.clearTimeout(renderTimer)
    renderTimer = window.setTimeout(() => {
      void drain()
    }, 160)
  }

  doc.onReplace((value) => {
    if (value === lastMarkdown) {
      return
    }
    lastMarkdown = value
    scheduleRender(value)
  })
  orca.on('theme', ({ colorScheme }) => {
    const next = colorScheme === 'dark' ? 'dark' : 'light'
    void view
      .setTheme(next, readCssColor('--orca-foreground', foregroundFallback(next)))
      .catch(setError)
  })

  try {
    await view.setMarkdown(lastMarkdown)
  } catch (error) {
    setError(error)
  }
}

function showFatal(error: unknown): void {
  ensureStyles()
  let app = document.querySelector<HTMLElement>('.mm-app')
  let detail: HTMLElement | null
  if (!app) {
    app = document.createElement('div')
    app.className = 'mm-app has-error is-fatal'
    app.innerHTML =
      '<div class="mm-overlay mm-error" role="alert"><div class="mm-card is-error">' +
      `<div class="mm-card-icon">${iconMarkup('warning')}</div>` +
      '<h2></h2><p></p><p class="mm-error-detail"></p></div></div>'
    document.body.append(app)
    const t = createT(typeof orca === 'undefined' ? undefined : orca.locale)
    const heading = app.querySelector('h2')
    const body = app.querySelector('.mm-card p')
    detail = app.querySelector<HTMLElement>('.mm-error-detail')
    if (heading) heading.textContent = t('errorTitle')
    if (body) body.textContent = t('errorBody')
  } else {
    app.classList.add('has-error')
    detail = app.querySelector<HTMLElement>('.mm-error-detail')
  }
  if (detail) {
    detail.textContent = errorMessage(error)
  }
}

void boot().catch(showFatal)
