import { Text } from 'slate'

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
    text: 'zz',
  },
  {
    anchor: {
      path: [0],
      offset: 3,
    },
    focus: {
      path: [0],
      offset: 4,
    },
    bold: true,
  },
]
export const test = decorations => {
  return Text.decorations({ text: 'abc' }, decorations)
}
export const output = [
  {
    leaf: { text: 'a' },
    position: { start: 0, end: 1, isFirst: true },
  },
  {
    leaf: { text: 'zz' },
    position: { start: 1, end: 3 },
  },
  {
    leaf: { text: 'c', bold: true },
    position: { start: 3, end: 4, isLast: true },
  },
]
