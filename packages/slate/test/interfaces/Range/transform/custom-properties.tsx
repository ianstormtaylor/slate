import { Range } from 'slate'

export const input = {
  anchor: {
    path: [0, 0],
    offset: 1,
  },
  focus: {
    path: [0, 0],
    offset: 3,
  },
  highlight: true,
}
export const test = value => {
  return Range.transform(
    value,
    {
      type: 'insert_text',
      path: [0, 0],
      offset: 0,
      text: 'a',
    },
    { affinity: 'inward' }
  )
}
export const output = {
  anchor: {
    path: [0, 0],
    offset: 2,
  },
  focus: {
    path: [0, 0],
    offset: 4,
  },
  highlight: true,
}
