// Hand-written typings for editor/vendor/markmap.js (the bundled markmap-lib + markmap-view).
// Only the surface the editor uses is declared; keep in sync with tools/markmap-entry.ts.

export interface INodeState {
  id: number
  /** Dot-separated sequence of the node and its ancestors, e.g. "1.3.2". */
  path: string
  /** Content-based key, unique among rendered nodes. */
  key: string
  /** Depth in the tree; the root has depth 1 in markmap-view. */
  depth: number
  size: [number, number]
  rect: { x: number; y: number; width: number; height: number }
}

export interface IPureNode {
  /** HTML of the node content. */
  content: string
  payload?: {
    /** Fold state: 0 (or falsy) is open, 1 is folded, 2 is folded without auto-folding children. */
    fold?: number
    [key: string]: unknown
  }
  children: IPureNode[]
}

export interface INode extends IPureNode {
  state: INodeState
  children: INode[]
}

export interface IMarkmapJSONOptions {
  autoFit: boolean
  color: string[]
  colorFreezeLevel: number
  duration: number
  extraCss: string[]
  extraJs: string[]
  fitRatio: number
  initialExpandLevel: number
  maxInitialScale: number
  maxWidth: number
  nodeMinHeight: number
  paddingX: number
  pan: boolean
  spacingHorizontal: number
  spacingVertical: number
  zoom: boolean
  lineWidth: number | number[]
}

export interface IMarkmapOptions {
  autoFit: boolean
  duration: number
  embedGlobalCSS: boolean
  fitRatio: number
  id?: string
  initialExpandLevel: number
  maxInitialScale: number
  pan: boolean
  scrollForPan: boolean
  style?: (id: string) => string
  toggleRecursively: boolean
  zoom: boolean
  color: (node: INode) => string
  lineWidth: (node: INode) => number
  maxWidth: number
  nodeMinHeight: number
  paddingX: number
  spacingHorizontal: number
  spacingVertical: number
}

export interface IPadding {
  left: number
  right: number
  top: number
  bottom: number
}

export interface IMarkmapState {
  id: string
  data?: INode
  highlight?: INode
  rect: { x1: number; y1: number; x2: number; y2: number }
}

export interface ITransformResult {
  content: string
  features: Record<string, boolean>
  frontmatter?: {
    title?: string
    markmap?: Partial<IMarkmapJSONOptions>
  }
  root: IPureNode
}

export class Transformer {
  constructor()
  transform(content: string): ITransformResult
}

/** The small part of a d3 selection that the editor touches. */
export interface MarkmapSelection {
  node(): SVGSVGElement | null
  call(fn: unknown, ...args: unknown[]): unknown
  on(event: string, handler: ((event: unknown) => void) | null): unknown
}

export interface ZoomBehavior {
  scaleExtent(extent: [number, number]): ZoomBehavior
  on(
    typenames: string,
    listener: ((event: { transform: ZoomTransformLike }) => void) | null
  ): ZoomBehavior
}

export class Markmap {
  options: IMarkmapOptions
  state: IMarkmapState
  svg: MarkmapSelection
  zoom: ZoomBehavior
  constructor(svg: string | SVGElement, opts?: Partial<IMarkmapOptions>)
  setOptions(opts?: Partial<IMarkmapOptions>): void
  setData(data?: IPureNode | null, opts?: Partial<IMarkmapOptions>): Promise<void>
  setHighlight(node?: INode | null): Promise<void>
  renderData(originData?: INode): Promise<void>
  toggleNode(data: INode, recursive?: boolean): Promise<void>
  fit(maxScale?: number): Promise<void>
  rescale(scale: number): Promise<void>
  ensureVisible(node: INode, padding?: Partial<IPadding>): Promise<void>
  centerNode(node: INode, padding?: Partial<IPadding>): Promise<void>
  findElement(node: INode): { data: INode; g: SVGGElement } | undefined
  destroy(): void
  static create(
    svg: string | SVGElement,
    opts?: Partial<IMarkmapOptions>,
    data?: IPureNode | null
  ): Markmap
}

export function deriveOptions(
  jsonOptions?: Partial<IMarkmapJSONOptions>
): Partial<IMarkmapOptions>
export const defaultColorFn: (node: INode) => string
export const globalCSS: string
export const refreshHook: { tap(fn: () => void): () => void; call(): void }

export interface ZoomTransformLike {
  x: number
  y: number
  k: number
}

export function zoomTransform(node: Element | SVGElement): ZoomTransformLike
