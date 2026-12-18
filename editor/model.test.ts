import { assert, test } from 'orca/testing'
import type { INode, IPureNode } from './vendor/markmap.js'
import {
  applyExpandLevel,
  applyFoldState,
  branchMarkdown,
  collectFoldState,
  countTree,
  diffTrees,
  findPath,
  headingPath,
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

test('duplicate sibling labels get distinct fold keys', () => {
  const tree = n('Root', [n('Risk', [n('a')]), n('Risk', [n('b')]), n('Plan')])
  tree.children[0].payload = { fold: 1 }
  tree.children[1].payload = { fold: 0 }
  const saved = collectFoldState(tree)
  assert.deepEqual([...saved.keys()], ['Root', 'Root\u001fRisk', 'Root\u001fRisk\u001e1'])
  assert.equal(saved.get('Root\u001fRisk'), 1)
  assert.equal(saved.get('Root\u001fRisk\u001e1'), 0)

  const next = n('Root', [n('Risk', [n('a')]), n('Risk', [n('b')]), n('Plan')])
  applyFoldState(next, saved, -1)
  assert.equal(next.children[0].payload?.fold, 1)
  assert.equal(next.children[1].payload?.fold, 0)
})

test('applyExpandLevel folds below the requested branch depth', () => {
  const make = () => n('Root', [n('A', [n('a1', [n('a1i')])]), n('B', [n('b1')])])

  const l1 = make()
  applyExpandLevel(l1, 1)
  assert.equal(l1.payload?.fold, 0)
  assert.equal(l1.children[0].payload?.fold, 1, 'depth-2 branch folds at level 1')
  assert.equal(l1.children[1].payload?.fold, 1)

  const l2 = make()
  applyExpandLevel(l2, 2)
  assert.equal(l2.children[0].payload?.fold, 0)
  assert.equal(l2.children[0].children[0].payload?.fold, 1, 'depth-3 branch folds at level 2')
  assert.equal(l2.children[0].children[0].children[0].payload, undefined, 'leaves carry no fold')

  const l3 = make()
  applyExpandLevel(l3, 3)
  assert.equal(l3.children[0].children[0].payload?.fold, 0)

  const all = make()
  all.payload = { fold: 0 }
  all.children[0].payload = { fold: 1 }
  applyExpandLevel(all, 'all')
  assert.equal(all.children[0].payload?.fold, 0)
  assert.equal(all.children[0].children[0].payload?.fold, 0)
})

test('diffTrees reports additions without flagging shifted siblings', () => {
  const before = n('Root', [n('A', [n('a1')]), n('B')])
  const after = n('Root', [n('New', [n('n1')]), n('A', [n('a1')]), n('B')])
  assert.deepEqual(diffTrees(before, after), {
    added: ['r.0', 'r.0.0'],
    modified: []
  })
  assert.deepEqual(diffTrees(before, before), { added: [], modified: [] })
})

test('diffTrees pairs edited siblings and finds nested additions', () => {
  const before = n('Root', [n('A', [n('a1')]), n('B')])
  const after = n('Root', [n('A renamed', [n('a1'), n('a2')]), n('B')])
  assert.deepEqual(diffTrees(before, after), {
    added: ['r.0.1'],
    modified: ['r.0']
  })
})

test('diffTrees flags root edits and formatting-only changes', () => {
  const before = n('Root', [n('<strong>A</strong>'), n('B')])
  const after = n('Root 2', [n('A'), n('B')])
  assert.deepEqual(diffTrees(before, after), {
    added: [],
    modified: ['r', 'r.0']
  })
})

test('diffTrees treats a reordered sibling as moved, not added', () => {
  const before = n('Root', [n('A'), n('B')])
  const after = n('Root', [n('B'), n('A')])
  assert.deepEqual(diffTrees(before, after), { added: [], modified: ['r.1'] })
})

test('headingPath lists the label chain from the root', () => {
  const target = n('a1')
  const tree = n('Root', [n('A', [target]), n('B')])
  assert.equal(headingPath(tree, target), 'Root > A > a1')
  assert.equal(headingPath(tree, n('elsewhere')), 'elsewhere')
})

test('branchMarkdown slices the original source using node line ranges', () => {
  const markdown = [
    '---',
    'title: Demo',
    '---',
    '# Root',
    '## Alpha',
    '- one',
    '## Beta',
    '- two',
    '- three'
  ].join('\n')
  const alpha = n('Alpha', [n('one')])
  alpha.payload = { lines: '4,5' }
  alpha.children[0].payload = { lines: '5,6' }
  const beta = n('Beta', [n('two'), n('three')])
  beta.payload = { lines: '6,7' }
  beta.children[0].payload = { lines: '7,8' }
  beta.children[1].payload = { lines: '8,9' }
  assert.equal(branchMarkdown(alpha, markdown), '## Alpha\n- one')
  assert.equal(branchMarkdown(beta, markdown), '## Beta\n- two\n- three')
  assert.equal(
    branchMarkdown(n('No lines', [n('child', [n('leaf')])]), markdown),
    '# No lines\n- child\n  - leaf'
  )
})
