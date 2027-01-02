import { NodeTransforms } from '../interfaces/transforms/node'
import { Editor, NullableProps } from '../interfaces/editor'
import { matchPath } from '../utils/match-path'
import { splitBesideVoid } from '../utils/split-beside-void'
import { Range } from '../interfaces/range'
import { Transforms } from '../interfaces/transforms'
import { Node } from '../interfaces/node'
import { Path } from '../interfaces/path'
import { Location } from '../interfaces'
import { NON_SETTABLE_NODE_PROPERTIES } from '../interfaces/transforms/general'

type GetProps = (node: Node, path: Path) => Partial<NullableProps<Node>>

const getUnsetKeys = (props: object) => {
  const keys: string[] = []
  for (const key in props) {
    const descriptor = Object.getOwnPropertyDescriptor(props, key)
    if (!descriptor || !('value' in descriptor) || descriptor.value != null) {
      return
    }
    keys.push(key)
  }
  return keys
}

export const setNodes: NodeTransforms['setNodes'] = (
  editor,
  props,
  options = {}
) => {
  Editor.withoutNormalizing(editor, () => {
    let { match, at = editor.selection, compare, merge } = options
    const {
      hanging = false,
      mode = 'lowest',
      replace = false,
      split = false,
      voids = false,
    } = options

    if (!at) {
      return
    }

    if (match == null) {
      match = Location.isPath(at)
        ? matchPath(editor, at)
        : n => Node.isElement(n) && Editor.isBlock(editor, n)
    }

    if (!hanging && Location.isRange(at)) {
      at = Editor.unhangRange(editor, at, { voids })
    }

    if (split && Location.isRange(at)) {
      if (
        Range.isCollapsed(at) &&
        Editor.leaf(editor, at.anchor)[0].text.length > 0
      ) {
        // If the range is collapsed in a non-empty node and 'split' is true, there's nothing to
        // set that won't get normalized away
        return
      }
      const keys =
        !replace && typeof props !== 'function' && getUnsetKeys(props)
      if (keys) {
        let hasProperty = false
        for (const [node] of Editor.nodes(editor, { at, match, mode, voids })) {
          if (keys.some(key => Object.hasOwn(node, key))) {
            hasProperty = true
            break
          }
        }
        if (!hasProperty) return
      }

      const rangeRef = Editor.rangeRef(editor, at, { affinity: 'inward' })
      const end = Range.end(at)
      const splitMode = mode === 'lowest' ? 'lowest' : 'highest'
      const splitOptions = { match, mode: splitMode } as const
      if (voids || !splitBesideVoid(editor, end, 'end', splitOptions)) {
        const endAtEndOfNode = Editor.isEnd(editor, end, end.path)
        Transforms.splitNodes(editor, {
          at: end,
          ...splitOptions,
          voids,
          always: !endAtEndOfNode,
        })
      }
      // The first split can move the start as well, as with a collapsed range.
      const start = Range.start(rangeRef.current!)
      if (voids || !splitBesideVoid(editor, start, 'start', splitOptions)) {
        const startAtStartOfNode = Editor.isStart(editor, start, start.path)
        Transforms.splitNodes(editor, {
          at: start,
          ...splitOptions,
          voids,
          always: !startAtStartOfNode,
        })
      }
      at = rangeRef.unref()!

      if (options.at == null) {
        Transforms.select(editor, at)
      }
    }

    if (!compare) {
      compare = (prop, nodeProp) => prop !== nodeProp
    }

    for (const [node, path] of Editor.nodes(editor, {
      at,
      match,
      mode,
      voids,
    })) {
      const properties: Record<string, unknown> = {}
      const newProperties: Record<string, unknown> = {}

      // You can't set properties on the editor node.
      if (path.length === 0) {
        continue
      }

      let hasChanges = false
      const nodeProps: Partial<NullableProps<Node>> =
        typeof props === 'function' ? (props as GetProps)(node, path) : props

      for (const k in nodeProps) {
        if (NON_SETTABLE_NODE_PROPERTIES.includes(k)) {
          continue
        }

        const hasKey = Object.hasOwn(node, k)
        const value: unknown = hasKey ? node[<keyof Node>k] : undefined

        const newValue: unknown = nodeProps[<keyof Node>k]

        if (compare(newValue, value) && (hasKey || newValue != null)) {
          hasChanges = true
          // Omit new properties from the old properties list
          if (hasKey) properties[k] = value
          // Omit properties that have been removed from the new properties list
          if (merge) {
            if (newValue != null) newProperties[k] = merge(value, newValue)
          } else {
            if (newValue != null) newProperties[k] = newValue
          }
        }
      }

      if (replace) {
        for (const k in node) {
          if (
            Object.hasOwn(node, k) &&
            !Object.hasOwn(nodeProps, k) &&
            !NON_SETTABLE_NODE_PROPERTIES.includes(k)
          ) {
            hasChanges = true
            properties[k] = node[<keyof Node>k]
          }
        }
      }

      if (hasChanges) {
        editor.apply({
          type: 'set_node',
          path,
          properties,
          newProperties,
        })
      }
    }
  })
}
