import type { INode, IPureNode } from './vendor/markmap.js'

/**
 * Pure tree helpers shared by the Markmap view and the unit tests. Nothing here touches the DOM
 * or markmap-view, so `orca plugin test` can run it in Node.
 */

const KEY_SEP = '\u001f'

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' '
}

/** Plain text of a node's rendered HTML content, used for search, titles and fold keys. */
export function htmlToText(html: string): string {
  return html
    .replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, body: string) => {
      if (body[0] === '#') {
        const code =
          body[1] === 'x' || body[1] === 'X'
            ? Number.parseInt(body.slice(2), 16)
            : Number.parseInt(body.slice(1), 10)
        return Number.isFinite(code) && code > 0 && code <= 0x10ffff
          ? String.fromCodePoint(code)
          : match
      }
      return NAMED_ENTITIES[body.toLowerCase()] ?? match
    })
    .replace(/\s+/g, ' ')
    .trim()
}

export function labelOf(node: IPureNode): string {
  return htmlToText(node.content)
}

export function rootKey(root: IPureNode): string {
  return labelOf(root)
}

export function childKey(parentKey: string, child: IPureNode): string {
  return `${parentKey}${KEY_SEP}${labelOf(child)}`
}

/** A document with no text and no children: an empty file or one holding only front matter. */
export function isEmptyTree(root: IPureNode): boolean {
  return labelOf(root) === '' && (root.children?.length ?? 0) === 0
}

export function countTree(root: IPureNode): { nodes: number; depth: number } {
  if (isEmptyTree(root)) {
    return { nodes: 0, depth: 0 }
  }
  let nodes = 0
  let depth = 0
  const visit = (node: IPureNode, nodeDepth: number): void => {
    nodes += 1
    if (nodeDepth > depth) {
      depth = nodeDepth
    }
    for (const child of node.children ?? []) {
      visit(child, nodeDepth + 1)
    }
  }
  visit(root, 1)
  return { nodes, depth }
}

export type FoldState = 0 | 1

/**
 * Snapshot which branches are folded, keyed by the chain of labels from the root, so a live edit
 * to the Markdown can keep the reader's folds on the branches that are still there.
 */
export function collectFoldState(root: IPureNode): Map<string, FoldState> {
  const saved = new Map<string, FoldState>()
  const visit = (node: IPureNode, key: string): void => {
    if (node.children?.length) {
      saved.set(key, node.payload?.fold ? 1 : 0)
    }
    for (const child of node.children ?? []) {
      visit(child, childKey(key, child))
    }
  }
  visit(root, rootKey(root))
  return saved
}

/**
 * Apply remembered folds (when present) or `initialExpandLevel` (when not) to a fresh tree.
 * The root has depth 1, so `initialExpandLevel: 2` shows the root and its first-level branches
 * with everything below them folded, while `-1` leaves everything open — the same meaning
 * markmap-view gives the front matter option. Mutates nodes' `payload.fold` in place.
 */
export function applyFoldState(
  root: IPureNode,
  saved: ReadonlyMap<string, FoldState>,
  initialExpandLevel: number
): void {
  const foldByDefault = initialExpandLevel >= 0
  const visit = (node: IPureNode, key: string, depth: number): void => {
    if (node.children?.length) {
      const remembered = saved.get(key)
      const fold =
        remembered === 1 || (remembered === undefined && foldByDefault && depth >= initialExpandLevel)
      node.payload = { ...node.payload, fold: fold ? 1 : 0 }
    }
    for (const child of node.children ?? []) {
      visit(child, childKey(key, child), depth + 1)
    }
  }
  visit(root, rootKey(root), 1)
}

/** Nodes whose label contains `query` (case-insensitive), in document order. */
export function searchNodes(root: INode, query: string): INode[] {
  const needle = query.trim().toLowerCase()
  const matches: INode[] = []
  if (!needle) {
    return matches
  }
  const visit = (node: INode): void => {
    if (labelOf(node).toLowerCase().includes(needle)) {
      matches.push(node)
    }
    for (const child of node.children ?? []) {
      visit(child)
    }
  }
  visit(root)
  return matches
}

/** The chain of nodes from `root` down to `target`, or null when `target` is not in the tree. */
export function findPath(root: IPureNode, target: IPureNode): IPureNode[] | null {
  if (root === target) {
    return [root]
  }
  for (const child of root.children ?? []) {
    const below = findPath(child, target)
    if (below) {
      return [root, ...below]
    }
  }
  return null
}

/**
 * Open every folded ancestor of `target` so it becomes visible. The target itself keeps its own
 * fold state: a folded node stays folded, its label is simply shown. Returns whether anything
 * changed (meaning a re-render is needed).
 */
export function unfoldAncestors(root: IPureNode, target: IPureNode): boolean {
  const path = findPath(root, target)
  if (!path) {
    return false
  }
  let changed = false
  for (const node of path.slice(0, -1)) {
    if (node.children?.length && node.payload?.fold) {
      node.payload = { ...node.payload, fold: 0 }
      changed = true
    }
  }
  return changed
}
