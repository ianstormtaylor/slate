import { Range, isObject, Node } from '..'
import { ExtendedType } from '../types/custom-types'
import { isDeepEqual } from '../utils/deep-equal'

/**
 * `Text` objects represent the nodes that contain the actual text content of a
 * Slate document along with any formatting properties. They are always leaf
 * nodes in the document tree as they cannot contain any children.
 */

export interface BaseText {
  text: string
}

export type Text = ExtendedType<'Text', BaseText>

export interface LeafPosition {
  start: number
  end: number
  isFirst?: true
  isLast?: true
}

export interface TextEqualsOptions {
  ignore?: readonly string[]
  loose?: boolean
}

export type DecoratedRange = Range & {
  /**
   * Customize how another decoration is merged into a text node. If not specified, `Object.assign` would be used.
   * It is useful for overlapping decorations with the same key but different values.
   */
  merge?: (leaf: Text, decoration: object) => void
}

export interface TextInterface {
  /**
   * Check if two text nodes are equal.
   *
   * When loose is set, the text is not compared. This is
   * used to check whether sibling text nodes can be merged.
   */
  equals: (text: Text, another: Text, options?: TextEqualsOptions) => boolean

  /**
   * Check if a value implements the `Text` interface.
   */
  isText: (value: any) => value is Text

  /**
   * Check if a value is a list of `Text` objects.
   */
  isTextList: (value: any) => value is Text[]

  /**
   * Check if some props are a partial of Text.
   */
  isTextProps: (props: any) => props is Partial<Text>

  /**
   * Check if an text matches set of properties.
   *
   * Note: this is for matching custom properties, and it does not ensure that
   * the `text` property are two nodes equal.
   */
  matches: (text: Text, props: Partial<Text>) => boolean

  /**
   * Get the leaves for a text node given decorations.
   */
  decorations: (
    node: Text,
    decorations: DecoratedRange[]
  ) => { leaf: Text; position?: LeafPosition }[]
}

const omitText = ({ text, ...rest }: Text) => rest

const findLeafIndex = (leafEnds: number[], offset: number) => {
  let low = 0
  let high = leafEnds.length

  while (low < high) {
    const middle = (low + high) >> 1

    if (leafEnds[middle] < offset) {
      low = middle + 1
    } else {
      high = middle
    }
  }

  return low
}

// eslint-disable-next-line no-redeclare
export const Text: TextInterface = {
  equals(text: Text, another: Text, options: TextEqualsOptions = {}): boolean {
    const { loose = false, ignore = [] } = options

    if (ignore.length === 0) {
      return loose
        ? isDeepEqual(omitText(text), omitText(another))
        : isDeepEqual(text, another)
    }

    const comparable = (node: Text) =>
      Object.fromEntries(
        Object.entries(node).filter(
          ([key]) => !(loose && key === 'text') && !ignore.includes(key)
        )
      )

    return isDeepEqual(comparable(text), comparable(another))
  },

  isText(value: any): value is Text {
    return isObject(value) && typeof value.text === 'string'
  },

  isTextList(value: any): value is Text[] {
    return Array.isArray(value) && value.every(val => Text.isText(val))
  },

  isTextProps(props: any): props is Partial<Text> {
    return (props as Partial<Text>).text !== undefined
  },

  matches(text: Text, props: Partial<Text>): boolean {
    for (const key in props) {
      if (key === 'text') {
        continue
      }

      if (
        !text.hasOwnProperty(key) ||
        text[<keyof Text>key] !== props[<keyof Text>key]
      ) {
        return false
      }
    }

    return true
  },

  decorations(
    node: Text,
    decorations: DecoratedRange[]
  ): { leaf: Text; position?: LeafPosition }[] {
    const leaves: { leaf: Text; position?: LeafPosition }[] = [
      { leaf: { ...node } },
    ]
    let leafEnds: number[] | undefined

    for (const dec of decorations) {
      const { anchor, focus, merge: mergeDecoration, ...rest } = dec
      const [start, end] = Range.edges(dec)
      const decorationStart = start.offset
      const decorationEnd = end.offset
      const merge = mergeDecoration ?? Object.assign

      if (!leafEnds) {
        leafEnds = []
        for (let i = 0, offset = 0; i < leaves.length; i++) {
          offset += leaves[i].leaf.text.length
          leafEnds.push(offset)
        }
      }

      let index = findLeafIndex(leafEnds, decorationStart)
      let leafEnd = index === 0 ? 0 : leafEnds[index - 1]

      for (; index < leaves.length && !(leafEnd > decorationEnd); index++) {
        const { leaf } = leaves[index]
        const leafStart = leafEnd
        leafEnd += leaf.text.length

        // If the range encompasses the entire leaf, add the range.
        if (decorationStart <= leafStart && leafEnd <= decorationEnd) {
          merge(leaf, rest)
          continue
        }

        // If the range expanded and match the leaf, or starts after, or ends before it, continue.
        // A collapsed range also skips the leaf when there is an empty leaf next to it at the same
        // offset, because that leaf gets the range.
        if (
          (decorationStart !== decorationEnd &&
            (decorationStart === leafEnd || decorationEnd === leafStart)) ||
          decorationStart > leafEnd ||
          decorationEnd < leafStart ||
          (decorationEnd === leafStart && index !== 0) ||
          (decorationStart === leafEnd && leafEnds[index + 1] === leafEnd)
        ) {
          continue
        }

        // Otherwise we need to split the leaf, at the start, end, or both,
        // and add the range to the middle intersecting section. Do the end
        // split first since we don't need to update the offset that way.
        let middle = leaf
        let before
        let after

        if (decorationEnd < leafEnd) {
          const off = decorationEnd - leafStart
          after = { leaf: { ...middle, text: middle.text.slice(off) } }
          middle = { ...middle, text: middle.text.slice(0, off) }
        }

        if (decorationStart > leafStart) {
          const off = decorationStart - leafStart
          before = { leaf: { ...middle, text: middle.text.slice(0, off) } }
          middle = { ...middle, text: middle.text.slice(off) }
        }

        merge(middle, rest)

        if (before) {
          leaves.splice(index, 0, before)
          leafEnds.splice(index, 0, leafStart + before.leaf.text.length)
          index++
        }

        leaves[index] = { leaf: middle }

        if (after) {
          leaves.splice(index + 1, 0, after)
          leafEnds.splice(index, 0, leafEnd - after.leaf.text.length)
          index++
        }
      }

      if (merge !== Object.assign || 'text' in rest) {
        leafEnds = undefined
      }
    }

    if (leaves.length > 1) {
      let currentOffset = 0
      for (const [index, item] of leaves.entries()) {
        const start = currentOffset
        const end = start + item.leaf.text.length
        const position: LeafPosition = { start, end }

        if (index === 0) position.isFirst = true
        if (index === leaves.length - 1) position.isLast = true

        item.position = position
        currentOffset = end
      }
    }

    return leaves
  },
}
