import {
  deriveOptions,
  type IMarkmapJSONOptions,
  type IMarkmapOptions,
  type INode
} from './vendor/markmap.js'

export type ColorScheme = 'light' | 'dark'

/** Branch colors chosen to read well on Orca's light and dark canvases. */
export const BRANCH_PALETTES: Record<ColorScheme, string[]> = {
  light: [
    '#2563eb',
    '#c2410c',
    '#0f766e',
    '#be123c',
    '#6d28d9',
    '#0e7490',
    '#a21caf',
    '#4d7c0f',
    '#4338ca',
    '#a16207'
  ],
  dark: [
    '#60a5fa',
    '#fb923c',
    '#2dd4bf',
    '#fb7185',
    '#a78bfa',
    '#22d3ee',
    '#e879f9',
    '#a3e635',
    '#818cf8',
    '#facc15'
  ]
}

export interface BuildOptionsInput {
  /** The `markmap:` block from the document's front matter, as normalized by markmap-lib. */
  frontmatter?: Partial<IMarkmapJSONOptions>
  scheme: ColorScheme
  /** Orca's current foreground color; the root node and root lines use it instead of a palette color. */
  foreground: string
  reducedMotion: boolean
  /** markmap's default: on macOS a plain scroll pans and pinch / Ctrl+scroll zooms. */
  scrollForPan: boolean
}

export interface BuiltMarkmapOptions {
  options: IMarkmapOptions
  /** Applied by applyFoldState() before setData, not by markmap-view. */
  initialExpandLevel: number
}

const defaultLineWidth = (node: INode): number => 1 + 2.6 / 2 ** (node.state?.depth ?? 1)

/**
 * Merge the style defaults for an editor pane with the document's `markmap:` front matter and
 * the active Orca theme. Always returns a complete options object so stale front matter values
 * disappear when an edit removes them (markmap's setOptions merges shallowly).
 */
export function buildMarkmapOptions({
  frontmatter,
  scheme,
  foreground,
  reducedMotion,
  scrollForPan
}: BuildOptionsInput): BuiltMarkmapOptions {
  const customColor = (frontmatter?.color?.length ?? 0) > 0
  const jsonOptions: Partial<IMarkmapJSONOptions> = { ...(frontmatter ?? {}) }
  if (!jsonOptions.color?.length) {
    jsonOptions.color = BRANCH_PALETTES[scheme]
  }
  if (jsonOptions.colorFreezeLevel == null) {
    jsonOptions.colorFreezeLevel = 2
  }
  const derived = deriveOptions(jsonOptions)
  const initialExpandLevel = derived.initialExpandLevel ?? -1

  const baseColor = derived.color ?? ((_node: INode) => foreground)
  const color = customColor
    ? baseColor
    : (node: INode) => (node.state?.depth === 1 ? foreground : baseColor(node))

  const options: IMarkmapOptions = {
    autoFit: false,
    duration: reducedMotion ? 0 : 380,
    embedGlobalCSS: true,
    fitRatio: 0.9,
    initialExpandLevel: -1,
    maxInitialScale: 1.1,
    pan: true,
    scrollForPan,
    toggleRecursively: false,
    zoom: true,
    color,
    lineWidth: defaultLineWidth,
    maxWidth: 320,
    nodeMinHeight: 20,
    paddingX: 8,
    spacingHorizontal: 72,
    spacingVertical: 6,
    ...derived
  }
  // Folds are seeded by the editor (applyFoldState) so live edits can keep them.
  options.initialExpandLevel = -1
  options.color = color
  if (reducedMotion) {
    options.duration = 0
  }
  return { options, initialExpandLevel }
}
