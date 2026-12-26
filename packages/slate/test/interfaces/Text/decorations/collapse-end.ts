import { Text } from 'slate'

export const input = [
  {
    anchor: {
      path: [0],
      offset: 1,
    },
    focus: {
      path: [0],
      offset: 1,
    },
    x: true,
  },
  {
    anchor: {
      path: [0],
      offset: 0,
    },
    focus: {
      path: [0],
      offset: 1,
    },
    y: true,
  },
]
export const test = decorations => {
  return Text.decorations({ text: 'ab' }, decorations)
}
export const output = [
  {
    leaf: { text: 'a', y: true },
    position: { start: 0, end: 1, isFirst: true },
  },
  {
    leaf: { text: '', x: true, y: true },
    position: { start: 1, end: 1 },
  },
  {
    leaf: { text: 'b' },
    position: { start: 1, end: 2, isLast: true },
  },
]
