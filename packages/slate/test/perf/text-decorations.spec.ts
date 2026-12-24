import assert from 'assert'
import { Text } from 'slate'

const COUNT = 1000

const range = (index: number) => ({
  anchor: { path: [0], offset: index * 4 + 1 },
  focus: { path: [0], offset: index * 4 + 3 },
  index,
})

const sorted = Array.from({ length: COUNT }, (_, i) => range(i))
const orders = {
  sorted,
  reversed: [...sorted].reverse(),
  shuffled: sorted.map((_, i) => range((i * 379) % COUNT)),
}

for (const [order, decorations] of Object.entries(orders)) {
  it(`Text.decorations reads only the leaves next to each of many ${order} decorations`, () => {
    let reads = 0
    const countReads = (value: string): any => ({
      get length() {
        reads++
        return value.length
      },
      slice: (start: number, end?: number) =>
        countReads(value.slice(start, end)),
      toString: () => value,
    })
    const text = 'abcd'.repeat(COUNT)
    const leaves = Text.decorations({ text: countReads(text) }, decorations)

    assert(reads < COUNT * 20, `read the text of leaves ${reads} times`)
    assert.strictEqual(leaves.map(({ leaf }) => `${leaf.text}`).join(''), text)
    assert.deepStrictEqual(
      leaves.filter(({ leaf }) => 'index' in leaf).map(o => o.position),
      sorted.map(({ anchor, focus }) => ({
        start: anchor.offset,
        end: focus.offset,
      }))
    )
  })
}
