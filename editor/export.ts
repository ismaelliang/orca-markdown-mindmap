import type { ColorScheme } from './options.js'

export interface ExportBounds {
  x1: number
  y1: number
  x2: number
  y2: number
}

export interface ExportOptions {
  scheme: ColorScheme
  /** Concrete background color (resolved from Orca's theme variables before calling). */
  background: string
  padding?: number
  /** Extra CSS appended to the standalone SVG (e.g. KaTeX rules with embedded fonts). */
  extraCss?: string
}

export interface ExportArtifact {
  svg: string
  width: number
  height: number
}

const SVG_NS = 'http://www.w3.org/2000/svg'

const TOKEN_GROUPS: Record<ColorScheme, Array<[string[], string]>> = {
  light: [
    [
      ['.hljs-doctag', '.hljs-keyword', '.hljs-meta .hljs-keyword', '.hljs-template-tag', '.hljs-template-variable', '.hljs-type', '.hljs-variable.language_'],
      '#cf222e'
    ],
    [['.hljs-title', '.hljs-title.class_', '.hljs-title.class_.inherited__', '.hljs-title.function_'], '#8250df'],
    [
      ['.hljs-attr', '.hljs-attribute', '.hljs-literal', '.hljs-meta', '.hljs-number', '.hljs-operator', '.hljs-selector-attr', '.hljs-selector-class', '.hljs-selector-id', '.hljs-variable'],
      '#0550ae'
    ],
    [['.hljs-meta .hljs-string', '.hljs-regexp', '.hljs-string'], '#0a3069'],
    [['.hljs-built_in', '.hljs-symbol'], '#953800'],
    [['.hljs-code', '.hljs-comment', '.hljs-formula'], '#6e7781'],
    [['.hljs-name', '.hljs-quote', '.hljs-selector-pseudo', '.hljs-selector-tag'], '#116329'],
    [['.hljs-bullet'], '#735c0f']
  ],
  dark: [
    [
      ['.hljs-doctag', '.hljs-keyword', '.hljs-meta .hljs-keyword', '.hljs-template-tag', '.hljs-template-variable', '.hljs-type', '.hljs-variable.language_'],
      '#ff7b72'
    ],
    [['.hljs-title', '.hljs-title.class_', '.hljs-title.class_.inherited__', '.hljs-title.function_'], '#d2a8ff'],
    [
      ['.hljs-attr', '.hljs-attribute', '.hljs-literal', '.hljs-meta', '.hljs-number', '.hljs-operator', '.hljs-selector-attr', '.hljs-selector-class', '.hljs-selector-id', '.hljs-variable'],
      '#79c0ff'
    ],
    [['.hljs-meta .hljs-string', '.hljs-regexp', '.hljs-string'], '#a5d6ff'],
    [['.hljs-built_in', '.hljs-symbol'], '#ffa657'],
    [['.hljs-code', '.hljs-comment', '.hljs-formula'], '#8b949e'],
    [['.hljs-name', '.hljs-quote', '.hljs-selector-pseudo', '.hljs-selector-tag'], '#7ee787'],
    [['.hljs-bullet'], '#f2cc60']
  ]
}

function readVar(style: CSSStyleDeclaration, name: string, fallback: string): string {
  const value = style.getPropertyValue(name).trim()
  return value && !value.includes('var(') ? value : fallback
}

function buildExportCss(
  scheme: ColorScheme,
  vars: Record<string, string>,
  monoFont: string
): string {
  const rootVars = Object.entries(vars)
    .filter(([name]) => name !== '--markmap-font')
    .map(([name, value]) => `${name}: ${value};`)
    .join(' ')
  const tokenRules = TOKEN_GROUPS[scheme]
    .map(
      ([selectors, color]) =>
        `${selectors.map((selector) => `.markmap-foreign ${selector}`).join(', ')} { color: ${color}; }`
    )
    .join('\n')
  return `
.markmap { ${rootVars} font: ${vars['--markmap-font']}; color: ${vars['--markmap-text-color']}; }
.markmap-foreign { display: inline-block; color: inherit; cursor: default; }
.markmap-node[data-depth='1'] .markmap-foreign { font-size: 15.5px; font-weight: 600; letter-spacing: -0.01em; }
.markmap-node[data-depth='2'] .markmap-foreign { font-weight: 500; }
.markmap-foreign a { color: var(--markmap-a-color); text-decoration: none; }
.markmap-foreign code { font-family: ${monoFont}; font-size: 0.9em; padding: 1px 5px; border-radius: 4px; }
.markmap-foreign pre { margin: 4px 0 0; }
.markmap-foreign pre > code { display: block; padding: 8px 10px; border-radius: 6px; overflow: hidden; white-space: pre; line-height: 1.45; background: var(--markmap-code-bg); }
.markmap-foreign table { border-collapse: collapse; font-size: 0.92em; }
.markmap-foreign th, .markmap-foreign td { padding: 2px 6px; border: var(--markmap-table-border); }
.markmap-foreign img { max-width: 100%; height: auto; border-radius: 4px; }
.markmap-foreign .katex-display { margin: 0.25em 0; }
.markmap-foreign .katex { font-size: 1.08em; }
${tokenRules}
`
}

/**
 * Build a self-contained SVG for the whole mind map from the live canvas: full map bounds as
 * viewBox (not the current pan/zoom), concrete theme colors inlined, no search/diff highlights,
 * and a solid background rect so it reads well when shared.
 */
export function buildExportSvg(
  svg: SVGSVGElement,
  bounds: ExportBounds,
  options: ExportOptions
): ExportArtifact {
  const padding = options.padding ?? 28
  const vbX = bounds.x1 - padding
  const vbY = bounds.y1 - padding
  const vbW = Math.max(1, bounds.x2 - bounds.x1 + padding * 2)
  const vbH = Math.max(1, bounds.y2 - bounds.y1 + padding * 2)
  const width = Math.ceil(vbW)
  const height = Math.ceil(vbH)
  const style = getComputedStyle(svg)
  const fallbackText = options.scheme === 'dark' ? '#e6e9ee' : '#1f2328'
  const fallbackBg = options.scheme === 'dark' ? '#101216' : '#ffffff'
  const vars: Record<string, string> = {
    '--markmap-text-color': readVar(style, '--markmap-text-color', fallbackText),
    '--markmap-font': readVar(
      style,
      '--markmap-font',
      `400 14px/1.5 ${style.fontFamily || 'ui-sans-serif, system-ui, sans-serif'}`
    ),
    '--markmap-a-color': readVar(style, '--markmap-a-color', '#2563eb'),
    '--markmap-a-hover-color': readVar(style, '--markmap-a-hover-color', '#2563eb'),
    '--markmap-code-bg': readVar(style, '--markmap-code-bg', options.scheme === 'dark' ? '#222731' : '#f1f3f5'),
    '--markmap-code-color': readVar(style, '--markmap-code-color', fallbackText),
    '--markmap-highlight-bg': readVar(style, '--markmap-highlight-bg', '#fff3bf'),
    '--markmap-circle-open-bg': readVar(style, '--markmap-circle-open-bg', options.scheme === 'dark' ? '#1c2027' : '#ffffff'),
    '--markmap-table-border': readVar(style, '--markmap-table-border', '1px solid rgba(127, 127, 127, 0.3)')
  }
  const monoFont = readVar(
    style,
    '--orca-font-mono',
    "ui-monospace, SFMono-Regular, Menlo, Consolas, 'DejaVu Sans Mono', monospace"
  )

  const clone = svg.cloneNode(true) as SVGSVGElement
  clone.querySelectorAll('.markmap-highlight').forEach((element) => element.remove())
  const viewport = Array.from(clone.children).find(
    (child) => child.tagName.toLowerCase() === 'g'
  ) as SVGGElement | undefined
  if (viewport) {
    viewport.removeAttribute('transform')
  }
  clone.setAttribute('xmlns', SVG_NS)
  clone.setAttribute('class', 'markmap')
  clone.setAttribute('viewBox', `${vbX} ${vbY} ${vbW} ${vbH}`)
  clone.setAttribute('width', String(width))
  clone.setAttribute('height', String(height))
  clone.removeAttribute('role')
  clone.removeAttribute('aria-label')

  // Circle fills are bound to a CSS variable by markmap-view; inline the concrete color so
  // other SVG consumers render them without our stylesheet.
  clone.querySelectorAll('g.markmap-node > circle').forEach((circle) => {
    const fill = circle.getAttribute('fill')
    if (fill && fill.includes('var(')) {
      circle.setAttribute('fill', vars['--markmap-circle-open-bg'])
    }
  })

  const exportStyle = document.createElementNS(SVG_NS, 'style')
  exportStyle.textContent = buildExportCss(options.scheme, vars, monoFont) + (options.extraCss ?? '')
  clone.append(exportStyle)

  const background = document.createElementNS(SVG_NS, 'rect')
  background.setAttribute('x', String(vbX))
  background.setAttribute('y', String(vbY))
  background.setAttribute('width', String(vbW))
  background.setAttribute('height', String(vbH))
  background.setAttribute('fill', options.background || fallbackBg)
  if (viewport) {
    clone.insertBefore(background, viewport)
  } else {
    clone.append(background)
  }

  const xml = new XMLSerializer().serializeToString(clone)
  return { svg: `<?xml version="1.0" encoding="UTF-8"?>\n${xml}`, width, height }
}

/** Rasterize an export SVG to PNG through a canvas (2x by default, capped at 5000 px a side). */
export async function svgToPngBlob(
  svgMarkup: string,
  width: number,
  height: number,
  pixelRatio = 2
): Promise<Blob> {
  const ratio = Math.min(pixelRatio, 5000 / Math.max(width, height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(width * ratio))
  canvas.height = Math.max(1, Math.round(height * ratio))
  const context = canvas.getContext('2d')
  if (!context) {
    throw new Error('Canvas 2D is unavailable')
  }
  // A data: URL keeps the canvas origin-clean; Chromium taints it when an SVG with
  // foreignObject HTML is loaded from a blob: URL, which makes toBlob() throw.
  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`
  const image = new Image()
  image.decoding = 'async'
  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve()
    image.onerror = () => reject(new Error('Could not rasterize the SVG'))
    image.src = url
  })
  context.drawImage(image, 0, 0, canvas.width, canvas.height)
  const png = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!png) {
    throw new Error('PNG encoding failed')
  }
  return png
}

/** Safe file name derived from the document title, e.g. "Atlas-2.0-Launch-Plan.png". */
export function exportFileName(title: string, extension: 'svg' | 'png'): string {
  const base = title
    .normalize('NFKC')
    .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/^[.-]+|[.-]+$/g, '')
    .slice(0, 64)
  return `${base || 'mindmap'}.${extension}`
}
