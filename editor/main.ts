import { start } from './sync'
import { createT } from './i18n'
import { STYLES } from './styles'
import { MarkmapView, type SearchState, type TreeStats, type ViewHooks } from './view'
import type { ColorScheme } from './options'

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
  collapse:
    '<path d="M4 14h6v6"/><path d="m10 14-7 7"/><path d="M20 10h-6V4"/><path d="m14 10 7-7"/>',
  expand:
    '<path d="M15 3h6v6"/><path d="m21 3-7 7"/><path d="M9 21H3v-6"/><path d="m3 21 7-7"/>',
  zoomIn:
    '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/><path d="M11 8v6"/><path d="M8 11h6"/>',
  zoomOut: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/><path d="M8 11h6"/>',
  fit:
    '<path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/>' +
    '<path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/>'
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
  <button class="mm-btn" data-ref="expand" type="button">${iconMarkup('expand')}</button>
  <button class="mm-btn" data-ref="collapse" type="button">${iconMarkup('collapse')}</button>
  <span class="mm-sep" aria-hidden="true"></span>
  <button class="mm-btn" data-ref="zoomOut" type="button">${iconMarkup('zoomOut')}</button>
  <button class="mm-btn mm-zoom" data-ref="zoomReset" type="button"><span data-ref="zoomLabel">100%</span></button>
  <button class="mm-btn" data-ref="zoomIn" type="button">${iconMarkup('zoomIn')}</button>
  <button class="mm-btn" data-ref="fit" type="button">${iconMarkup('fit')}</button>
</div>
<div class="mm-hint" data-ref="hint"></div>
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
    collapse: $<HTMLButtonElement>('collapse'),
    expand: $<HTMLButtonElement>('expand'),
    zoomOut: $<HTMLButtonElement>('zoomOut'),
    zoomReset: $<HTMLButtonElement>('zoomReset'),
    zoomLabel: $<HTMLSpanElement>('zoomLabel'),
    zoomIn: $<HTMLButtonElement>('zoomIn'),
    fit: $<HTMLButtonElement>('fit'),
    hint: $<HTMLDivElement>('hint'),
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
  labelButton(el.searchOpen, t('searchHint'))
  labelButton(el.searchPrev, t('prevMatch'))
  labelButton(el.searchNext, t('nextMatch'))
  labelButton(el.searchClose, t('clearSearch'))
  labelButton(el.collapse, t('collapseHint'))
  labelButton(el.expand, t('expandHint'))
  labelButton(el.zoomOut, t('zoomOut'))
  labelButton(el.zoomIn, t('zoomIn'))
  labelButton(el.fit, t('fit'))
  labelButton(el.zoomReset, t('zoomReset', { percent: 100 }))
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

  const scheme = currentScheme()
  // Assigned below, once the view exists; the empty-state hook uses it to close an open search box.
  let closeSearch = (): void => {}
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
    onEmpty(empty: boolean) {
      app.classList.toggle('is-empty', empty)
      if (empty) {
        closeSearch()
      }
    },
    onLink(url: string) {
      const shell = orca.shell
      if (shell) {
        void shell.openExternal(url).catch(() => undefined)
      }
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
    if (!app.classList.contains('is-empty') && !app.classList.contains('has-error')) {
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

  // ── Toolbar ───────────────────────────────────────────────────────────────
  el.collapse.addEventListener('click', () => {
    void view.collapseToFirstLevel().catch(setError)
  })
  el.expand.addEventListener('click', () => {
    void view.expandAll().catch(setError)
  })
  el.zoomOut.addEventListener('click', () => view.zoomOut())
  el.zoomIn.addEventListener('click', () => view.zoomIn())
  el.zoomReset.addEventListener('click', () => view.resetZoom())
  el.fit.addEventListener('click', () => view.fit())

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
      if (!el.searchBox.hidden) {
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
