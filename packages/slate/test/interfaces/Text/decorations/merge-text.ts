import { Text } from 'slate'

const merge = (leaf: Text) => {
  leaf.text = `${leaf.text}!!`
}

export const input = [
  {
    anchor: {
      path: [0],
      offset: 1,
    },
    focus: {
      path: [0],
      offset: 2,
    },
    merge,
  },
  {
    anchor: {
      path: [0],
      offset: 3,
    },
    focus: {
      path: [0],
      offset: 5,
    },
    decoration: 'decoration',
  },
]
export const test = decorations => {
  return Text.decorations({ text: 'abc', mark: 'mark' }, decorations)
}
export const output = [
  {
    leaf: {
      text: 'a',
      mark: 'mark',
    },
    position: { start: 0, end: 1, isFirst: true },
  },
  {
    leaf: {
      text: 'b!',
      mark: 'mark',
    },
    position: { start: 1, end: 3 },
  },
  {
    leaf: {
      text: '!',
      mark: 'mark',
      decoration: 'decoration',
    },
    position: { start: 3, end: 4 },
  },
  {
    leaf: {
      text: 'c',
      mark: 'mark',
      decoration: 'decoration',
    },
    position: { start: 4, end: 5, isLast: true },
  },
]
