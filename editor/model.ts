import type { INode, IPureNode } from './vendor/markmap.js'

/**
 * Pure tree helpers shared by the Markmap view and the unit tests. Nothing here touches the DOM
 * or markmap-view, so `orca plugin test` can run it in Node.
 */

const KEY_SEP = '\u001f'
const DUP_SEP = '\u001e'

/** Structural index path of the root used by diffTrees() and the view's path lookup. */
export const ROOT_INDEX = 'r'

/** How many branch levels below the root to show, or 'all' for a fully expanded tree. */
export type ExpandLevel = 1 | 2 | 3 | 'all'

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

/**
 * Fold keys for a sibling list. The first child with a given label keeps the plain parent+label
 * key; later siblings with the same label get a `\u001e<n>` occurrence suffix so duplicate
 * siblings (e.g. two "Risks" branches) no longer collapse onto one Map entry.
 */
export function childKeys(parentKey: string, children: readonly IPureNode[]): string[] {
  const seen = new Map<string, number>()
  return children.map((child) => {
    const base = childKey(parentKey, child)
    const occurrence = seen.get(base) ?? 0
    seen.set(base, occurrence + 1)
    return occurrence === 0 ? base : `${base}${DUP_SEP}${occurrence}`
  })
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
 * Snapshot which branches are folded, keyed by the chain of labels from the root (plus occurrence
 * suffixes for duplicate sibling labels), so a live edit to the Markdown can keep the reader's
 * folds on the branches that are still there.
 */
export function collectFoldState(root: IPureNode): Map<string, FoldState> {
  const saved = new Map<string, FoldState>()
  const visit = (node: IPureNode, key: string): void => {
    if (node.children?.length) {
      saved.set(key, node.payload?.fold ? 1 : 0)
    }
    const children = node.children ?? []
    const keys = childKeys(key, children)
    children.forEach((child, index) => visit(child, keys[index]))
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
    const children = node.children ?? []
    const keys = childKeys(key, children)
    children.forEach((child, index) => visit(child, keys[index], depth + 1))
  }
  visit(root, rootKey(root), 1)
}

/**
 * Fold a tree to show `level` branch levels below the root: level 1 keeps the root and its
 * immediate branches visible, level 2 keeps grandchildren too, and 'all' unfolds everything.
 * Mutates nodes' `payload.fold` in place.
 */
export function applyExpandLevel(root: IPureNode, level: ExpandLevel): void {
  const visit = (node: IPureNode, depth: number): void => {
    if (node.children?.length) {
      const fold = level === 'all' ? false : depth >= level + 1
      node.payload = { ...node.payload, fold: fold ? 1 : 0 }
    }
    for (const child of node.children ?? []) {
      visit(child, depth + 1)
    }
  }
  visit(root, 1)
}

export interface TreeDiff {
  /** Structural index paths (new tree) of nodes that did not exist before, including descendants. */
  added: string[]
  /** Structural index paths (new tree) of nodes whose content or paired position changed. */
  modified: string[]
}

/**
 * Compare the previous and next trees for the "diff pulse" highlight. Siblings are aligned with
 * a longest-common-subsequence pass on their plain-text labels, so inserting one new branch does
 * not mark every following sibling as changed. Unmatched sibling runs between anchors are paired
 * positionally as modified (the extra new ones count as added).
 */
export function diffTrees(before: IPureNode, after: IPureNode): TreeDiff {
  const diff: TreeDiff = { added: [], modified: [] }

  const markAdded = (node: IPureNode, indexPath: string): void => {
    diff.added.push(indexPath)
    ;(node.children ?? []).forEach((child, index) => {
      markAdded(child, `${indexPath}.${index}`)
    })
  }

  const diffChildren = (oldChildren: IPureNode[], newChildren: IPureNode[], parentPath: string): void => {
    const n = oldChildren.length
    const m = newChildren.length
    if (m === 0) {
      return
    }
    if (n === 0) {
      newChildren.forEach((child, index) => markAdded(child, `${parentPath}.${index}`))
      return
    }
    const oldLabels = oldChildren.map(labelOf)
    const newLabels = newChildren.map(labelOf)
    const lcs: Uint32Array[] = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1))
    for (let i = n - 1; i >= 0; i -= 1) {
      for (let j = m - 1; j >= 0; j -= 1) {
        lcs[i][j] =
          oldLabels[i] === newLabels[j]
            ? lcs[i + 1][j + 1] + 1
            : Math.max(lcs[i + 1][j], lcs[i][j + 1])
      }
    }
    const anchors: Array<[number, number]> = []
    let i = 0
    let j = 0
    while (i < n && j < m) {
      if (oldLabels[i] === newLabels[j]) {
        anchors.push([i, j])
        i += 1
        j += 1
      } else if (lcs[i + 1][j] >= lcs[i][j + 1]) {
        i += 1
      } else {
        j += 1
      }
    }
    anchors.push([n, m])
    const anchoredOld = new Set(anchors.map(([oldIndex]) => oldIndex))
    const movedOld = new Set<number>()
    const takeMoved = (label: string): IPureNode | null => {
      for (let index = 0; index < n; index += 1) {
        if (!anchoredOld.has(index) && !movedOld.has(index) && oldLabels[index] === label) {
          movedOld.add(index)
          return oldChildren[index]
        }
      }
      return null
    }

    let oldPos = 0
    let newPos = 0
    for (const [anchorOld, anchorNew] of anchors) {
      const oldGap = anchorOld - oldPos
      const newGap = anchorNew - newPos
      for (let k = 0; k < newGap; k += 1) {
        const newChild = newChildren[newPos + k]
        const childPath = `${parentPath}.${newPos + k}`
        if (k < oldGap) {
          diffPair(oldChildren[oldPos + k], newChild, childPath, true)
        } else {
          // A sibling that moved here from elsewhere is a move, not an addition.
          const moved = takeMoved(newLabels[newPos + k])
          if (moved) {
            diffPair(moved, newChild, childPath, true)
          } else {
            markAdded(newChild, childPath)
          }
        }
      }
      if (anchorOld < n && anchorNew < m) {
        diffPair(oldChildren[anchorOld], newChildren[anchorNew], `${parentPath}.${anchorNew}`, false)
      }
      oldPos = anchorOld + 1
      newPos = anchorNew + 1
    }
  }

  const diffPair = (
    oldNode: IPureNode,
    newNode: IPureNode,
    newPath: string,
    forceModified: boolean
  ): void => {
    if (forceModified || oldNode.content !== newNode.content) {
      diff.modified.push(newPath)
    }
    diffChildren(oldNode.children ?? [], newNode.children ?? [], newPath)
  }

  diffPair(before, after, ROOT_INDEX, false)
  return diff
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

/** Heading path from the root to `target`, e.g. "Atlas 2.0 > Team > Frontend". */
export function headingPath(root: IPureNode, target: IPureNode): string {
  const path = findPath(root, target)
  if (!path) {
    return labelOf(target)
  }
  const labels = path.map(labelOf).filter(Boolean)
  return labels.length ? labels.join(' > ') : labelOf(target)
}

/** The 0-based [start, end) source line range markmap's sourceLines plugin stored on a node. */
export function lineRangeOf(node: IPureNode): [number, number] | null {
  const raw = node.payload?.lines
  let start: number
  let end: number
  if (typeof raw === 'string') {
    const match = /^(\d+)\s*,\s*(\d+)$/.exec(raw.trim())
    if (!match) {
      return null
    }
    start = Number(match[1])
    end = Number(match[2])
  } else if (Array.isArray(raw) && raw.length === 2) {
    start = Number(raw[0])
    end = Number(raw[1])
  } else {
    return null
  }
  return Number.isFinite(start) && Number.isFinite(end) && end > start ? [start, end] : null
}

function fallbackBranchMarkdown(node: IPureNode): string {
  const lines = [`# ${labelOf(node)}`.trimEnd()]
  const walk = (current: IPureNode, depth: number): void => {
    for (const child of current.children ?? []) {
      lines.push(`${'  '.repeat(depth)}- ${labelOf(child)}`)
      walk(child, depth + 1)
    }
  }
  walk(node, 0)
  return lines.join('\n')
}

/**
 * Original Markdown source for a node and all of its descendants, sliced from the current
 * document using the line ranges markmap keeps on each node. Falls back to a bullet outline
 * when no node carries line data.
 */
export function branchMarkdown(node: IPureNode, markdown: string): string {
  let start = Number.POSITIVE_INFINITY
  let end = Number.NEGATIVE_INFINITY
  const visit = (current: IPureNode): void => {
    const range = lineRangeOf(current)
    if (range) {
      start = Math.min(start, range[0])
      end = Math.max(end, range[1])
    }
    for (const child of current.children ?? []) {
      visit(child)
    }
  }
  visit(node)
  if (Number.isFinite(start) && Number.isFinite(end) && end > start) {
    const lines = markdown.split(/\r?\n/)
    const slice = lines.slice(start, end).join('\n').replace(/\s+$/, '')
    if (slice.trim()) {
      return slice
    }
  }
  return fallbackBranchMarkdown(node)
}
