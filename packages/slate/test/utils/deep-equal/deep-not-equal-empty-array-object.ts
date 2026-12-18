import { isDeepEqual } from 'slate/src/utils/deep-equal'

export const input = {
  objectA: {
    text: 'same text',
    data: {},
  },
  objectB: {
    text: 'same text',
    data: [],
  },
}

export const test = ({ objectA, objectB }) => {
  return isDeepEqual(objectA, objectB)
}

export const output = false
