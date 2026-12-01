import { Range } from 'slate'

export const input = {
  range: {
    anchor: { path: [0], offset: 2 },
    focus: { path: [0], offset: 3 },
  },
  target: {
    anchor: { path: [0], offset: 0 },
    focus: { path: [0], offset: 5 },
  },
}
export const test = ({ range, target }) => {
  return Range.includes(range, target)
}
export const output = true
