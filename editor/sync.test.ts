import { assert, mockEditorHost, test } from 'orca/testing'
import { start } from './sync'

test('starts with the file and receives outside edits without pushing any back', async () => {
  const host = mockEditorHost({ text: '# One' })
  const doc = await start()
  assert.equal(doc.value, '# One')

  const seen: string[] = []
  doc.onReplace((value) => seen.push(value))
  host.replace('# Two')
  await host.flush()

  assert.deepEqual(seen, ['# Two'])
  assert.equal(doc.value, '# Two')
  assert.equal(host.text, '# Two')
  assert.equal(host.edits.length, 0)
  doc.dispose()
  host.dispose()
})
