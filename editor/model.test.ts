import { assert, test } from 'orca/testing'
import type { INode, IPureNode } from './vendor/markmap.js'
import {
  applyFoldState,
  collectFoldState,
  countTree,
  findPath,
  htmlToText,
  isEmptyTree,
  labelOf,
  searchNodes,
  unfoldAncestors
} from './model'

function n(content: string, children: IPureNode[] = []): IPureNode {
  return { content, children }
}

test('htmlToText strips markup, checkboxes and decodes entities', () => {
  assert.equal(htmlToText('<strong>Hello</strong> &amp; <em>world</em>'), 'Hello & world')
  assert.equal(
    htmlToText('<svg width="16" height="16"><path d="M0 0"/></svg> done'),
    'done'
  )
  assert.equal(htmlToText('A &#8594; B &lt; C&nbsp;D'), 'A → B < C D')
  assert.equal(htmlToText('<code>x</code><code>y</code>'), 'x y')
})

test('isEmptyTree and countTree agree on empty documents', () => {
  const empty = n('')
  assert.equal(isEmptyTree(empty), true)
  assert.deepEqual(countTree(empty), { nodes: 0, depth: 0 })
  assert.equal(isEmptyTree(n('', [n('A')])), false)
})

test('countTree counts nodes and depth', () => {
  const tree = n('Root', [
    n('A', [n('a1'), n('a2')]),
    n('B', [n('b1', [n('b1i')])])
  ])
  assert.deepEqual(countTree(tree), { nodes: 7, depth: 4 })
})

test('applyFoldState honours initialExpandLevel by depth', () => {
  const make = () => n('Root', [n('A', [n('a1', [n('a1i')])]), n('B')])
  const none = new Map<string, 0 | 1>()

  const open = make()
  applyFoldState(open, none, -1)
  assert.equal(open.payload?.fold, 0)
  assert.equal(open.children[0].payload?.fold, 0)
  assert.equal(open.children[0].children[0].payload?.fold, 0)

  const level2 = make()
  applyFoldState(level2, none, 2)
  assert.equal(level2.payload?.fold, 0, 'root stays open')
  assert.equal(level2.children[0].payload?.fold, 1, 'first-level branch folds')
  assert.equal(level2.children[1].payload?.fold, undefined, 'leaves carry no fold state')

  const level1 = make()
  applyFoldState(level1, none, 1)
  assert.equal(level1.payload?.fold, 1, 'level 1 folds the root')
})

test('collectFoldState is keyed by label chain, not array position', () => {
  const before = n('Root', [n('A', [n('a1')]), n('B', [n('b1')])])
  before.children[0].payload = { fold: 1 }
  before.children[1].payload = { fold: 0 }
  const saved = collectFoldState(before)
  assert.deepEqual([...saved], [
    ['Root', 0],
    ['Root\u001fA', 1],
    ['Root\u001fB', 0]
  ])

  // Insert a new branch before A and rename B's label: A keeps its fold, B starts fresh.
  const after = n('Root', [n('C', [n('c1')]), n('A', [n('a1')]), n('B renamed', [n('b1')])])
  applyFoldState(after, saved, -1)
  assert.equal(after.children[0].payload?.fold, 0, 'new branch uses the default')
  assert.equal(after.children[1].payload?.fold, 1, 'A is still folded')
  assert.equal(after.children[2].payload?.fold, 0, 'renamed branch starts open')
})

test('remembered folds win over initialExpandLevel; unknown branches use it', () => {
  const before = n('Root', [n('A', [n('a1')])])
  before.children[0].payload = { fold: 0 }
  const saved = collectFoldState(before)
  const after = n('Root', [n('A', [n('a1')]), n('B', [n('b1')])])
  applyFoldState(after, saved, 2)
  assert.equal(after.children[0].payload?.fold, 0, 'A was open before, stays open')
  assert.equal(after.children[1].payload?.fold, 1, 'B is new, follows level 2')
})

test('searchNodes matches labels case-insensitively in document order', () => {
  const tree = n('Roadmap', [
    n('Alpha <em>plan</em>', [n('alpha notes')]),
    n('Beta'),
    n('Gamma 计划')
  ]) as INode
  assert.deepEqual(
    searchNodes(tree, 'ALPHA').map(labelOf),
    ['Alpha plan', 'alpha notes']
  )
  assert.deepEqual(
    searchNodes(tree, '计划').map(labelOf),
    ['Gamma 计划']
  )
  assert.deepEqual(
    searchNodes(tree, 'road').map(labelOf),
    ['Roadmap']
  )
  assert.deepEqual(searchNodes(tree, '   '), [])
  assert.deepEqual(searchNodes(tree, 'missing'), [])
})

test('unfoldAncestors opens folded parents but leaves the target itself folded', () => {
  const tree = n('Root', [n('A', [n('a1', [n('a1i')])])])
  tree.payload = { fold: 1 }
  tree.children[0].payload = { fold: 1 }
  const a1 = tree.children[0].children[0]
  a1.payload = { fold: 1 }

  assert.deepEqual(
    (findPath(tree, a1) ?? []).map(labelOf),
    ['Root', 'A', 'a1']
  )
  assert.equal(unfoldAncestors(tree, a1), true)
  assert.equal(tree.payload?.fold, 0)
  assert.equal(tree.children[0].payload?.fold, 0)
  assert.equal(a1.payload?.fold, 1, 'target keeps its own fold')
  assert.equal(unfoldAncestors(tree, a1), false, 'second call has nothing to open')
  assert.equal(unfoldAncestors(tree, n('elsewhere')), false)
})
