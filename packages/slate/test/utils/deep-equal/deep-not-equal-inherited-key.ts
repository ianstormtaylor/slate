import { isDeepEqual } from 'slate/src/utils/deep-equal'

export const input = {
  objectA: {
    text: 'same text',
  },
  objectB: {
    text: 'same text',
    constructor: 'custom',
  },
}

export const test = ({ objectA, objectB }) => {
  return isDeepEqual(objectA, objectB)
}

export const output = false
