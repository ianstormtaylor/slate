import { Text } from 'slate'

const collapsed = (offset: number, name: string) => ({
  anchor: { path: [0], offset },
  focus: { path: [0], offset },
  [name]: true,
})

export const input = [
  collapsed(0, 'a'),
  collapsed(0, 'b'),
  collapsed(1, 'c'),
  collapsed(1, 'd'),
  collapsed(1, 'e'),
  collapsed(2, 'f'),
  collapsed(2, 'g'),
]
export const test = decorations => {
  return Text.decorations({ text: 'xy' }, decorations)
}
export const output = [
  {
    leaf: { text: '', a: true, b: true },
    position: { start: 0, end: 0, isFirst: true },
  },
  {
    leaf: { text: 'x' },
    position: { start: 0, end: 1 },
  },
  {
    leaf: { text: '', c: true, d: true, e: true },
    position: { start: 1, end: 1 },
  },
  {
    leaf: { text: 'y' },
    position: { start: 1, end: 2 },
  },
  {
    leaf: { text: '', f: true, g: true },
    position: { start: 2, end: 2, isLast: true },
  },
]
