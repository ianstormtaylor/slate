import { Transforms } from '../interfaces/transforms'
import { Editor } from '../interfaces/editor'
import { Range } from '../interfaces/range'
import { Path } from '../interfaces/path'
import { Point } from '../interfaces/point'
import { Text } from '../interfaces/text'
import { Element } from '../interfaces/element'
import { Descendant, Node, NodeEntry } from '../interfaces/node'
import { TextTransforms } from '../interfaces/transforms/text'
import { getDefaultInsertLocation } from '../utils'
import { Location, PathRef } from '../interfaces'
import { getInsertionPoint } from '../utils/get-insertion-point'
import { deleteRangeForInsertion } from '../utils/delete-range-for-insertion'

/**
 * Get the text and inlines of a fragment as the content of a single block, with
 * a line break between blocks. Returns `null` if the fragment has a block that
 * can't become inline content.
 */
const getInlineContent = (
  editor: Editor,
  fragment: Node[],
  shouldPreserve?: (node: Element) => boolean
): Descendant[] | null => {
  const content: Descendant[] = []
  let lastPath: Path | undefined

  for (const [node, path] of Node.nodes(
    { children: fragment as Descendant[] },
    { pass: ([n]) => Node.isElement(n) && editor.isInline(n) }
  )) {
    if (path.length === 0) continue

    if (Node.isElement(node) && !editor.isInline(node)) {
      if (
        editor.isVoid(node) ||
        (shouldPreserve &&
          Editor.hasBlocks(editor, node) &&
          shouldPreserve(node))
      ) {
        return null
      }
      continue
    }

    if (lastPath && !Path.isSibling(path, lastPath)) {
      const last = content[content.length - 1]
      if (Text.isText(last)) {
        content[content.length - 1] = { ...last, text: `${last.text}\n` }
      } else {
        content.push({ text: '\n' })
      }
    }

    content.push(node as Descendant)
    lastPath = path
  }

  return content
}

export const insertFragment: TextTransforms['insertFragment'] = (
  editor,
  fragment,
  options = {}
) => {
  Editor.withoutNormalizing(editor, () => {
    const {
      hanging = false,
      voids = false,
      select = options.at == null,
      filter,
      shouldPreserve,
    } = options
    if (!fragment.length) return

    const blockAt = (point: Point) =>
      Editor.above<Element>(editor, {
        match: n => Node.isElement(n) && Editor.isBlock(editor, n),
        at: point,
        voids,
      })

    if (filter) {
      const at = options.at ?? getDefaultInsertLocation(editor)
      const start = Editor.start(editor, at)
      const blockEntry = blockAt(start)
      if (!blockEntry) return
      const filterOptions = { blockEntry }
      const filterNode = (node: Node): Node | null => {
        if (!filter(node, filterOptions)) return null
        if (!Node.isElement(node)) return node

        const children = node.children
          .map(filterNode)
          .filter((child): child is Descendant => child !== null)
        if (!children.length && !editor.isVoid(node)) return null
        return { ...node, children }
      }

      fragment = fragment
        .map(filterNode)
        .filter((node): node is Node => node !== null)
      if (!fragment.length) return
    }

    let insertion: ReturnType<typeof getInsertionPoint> | undefined
    if (
      options.at == null &&
      editor.selection &&
      Range.isCollapsed(editor.selection)
    ) {
      insertion = getInsertionPoint(editor, editor.selection.anchor)
      if (!Point.equals(insertion.point, editor.selection.anchor))
        Transforms.select(editor, insertion.point)
    }
    let { at = getDefaultInsertLocation(editor), batchDirty = true } = options

    if (Location.isRange(at)) {
      if (!hanging) {
        const [, end] = Range.edges(at)
        const endOfDoc = Editor.end(editor, [])

        if (!Point.equals(end, endOfDoc)) {
          at = Editor.unhangRange(editor, at, { voids })
        }
      }

      if (Range.isCollapsed(at)) {
        at = at.anchor
      } else {
        const end = Range.end(at)

        if (!voids && Editor.void(editor, { at: end })) {
          return
        }

        const point = deleteRangeForInsertion(editor, at, voids)
        if (!point) return
        at = point
      }
    } else if (Location.isPath(at)) {
      at = Editor.start(editor, at)
    }

    if (!voids && Editor.void(editor, { at })) {
      return
    }

    // If the insert point is at the edge of an inline node, move it outside
    // instead since it will need to be split otherwise.
    const inlineElementMatch = Editor.above(editor, {
      at,
      match: n => Node.isElement(n) && Editor.isInline(editor, n),
      mode: 'highest',
      voids,
    })

    if (inlineElementMatch && insertion?.inlineAffinity !== 'inside') {
      const [, inlinePath] = inlineElementMatch

      const parent = Node.parent(editor, inlinePath)
      const index = inlinePath[inlinePath.length - 1]

      if (Editor.isEnd(editor, at, inlinePath)) {
        const afterPath = Path.next(inlinePath)
        if (!Text.isText(parent.children[index + 1])) {
          Transforms.insertNodes(editor, { text: '' }, { at: afterPath, voids })
        }
        at = Editor.start(editor, afterPath)
      } else if (Editor.isStart(editor, at, inlinePath)) {
        if (Text.isText(parent.children[index - 1])) {
          at = Editor.end(editor, Path.previous(inlinePath))
        } else {
          Transforms.insertNodes(
            editor,
            { text: '' },
            { at: inlinePath, voids }
          )
          at = Editor.start(editor, inlinePath)
        }
      }
    }

    const [block, blockPath] = blockAt(at)!

    // The blocks of the fragment can't split or replace an isolated block, so
    // insert their content into it instead.
    if (Editor.isIsolated(editor, block)) {
      const content = getInlineContent(editor, fragment, shouldPreserve)
      if (content) {
        if (!content.length) return
        fragment = content
      }
    }

    const isBlockStart = Editor.isStart(editor, at, blockPath)
    const isBlockEnd = Editor.isEnd(editor, at, blockPath)
    const isBlockEmpty = isBlockStart && isBlockEnd
    const [, firstLeafPath] = Node.first({ children: fragment }, [])
    const [, lastLeafPath] = Node.last({ children: fragment }, [])

    // For each node in the fragment, determine what level of wrapping should
    // be kept. At minimum, all text nodes will be inserted, but if
    // `shouldInsert` returns true for some ancestor of a particular text node,
    // then the entire ancestor will be inserted rather than inserting the text
    // nodes individually.
    const shouldInsert = ([n, p]: NodeEntry) => {
      const isRoot = p.length === 0
      if (isRoot) {
        return false
      }

      // If the destination block is empty, insert all top-level blocks of the
      // fragment.
      if (isBlockEmpty) {
        return true
      }

      const mergesAtStart = !isBlockStart && Path.isAncestor(p, firstLeafPath)
      const mergesAtEnd = !isBlockEnd && Path.isAncestor(p, lastLeafPath)
      if (
        (mergesAtStart || mergesAtEnd) &&
        Node.isElement(n) &&
        !editor.isVoid(n) &&
        !editor.isInline(n)
      ) {
        return (
          !!shouldPreserve && Editor.hasBlocks(editor, n) && shouldPreserve(n)
        )
      }

      // Always insert void nodes, inline elements and text nodes.
      return true
    }

    // Whether the current node is in the first block of the fragment.
    let starting = true

    // Inline nodes in the first block of the fragment, to be merged with the
    // destination block.
    const starts: Descendant[] = []

    // Blocks in the middle of the fragment.
    const middles: Element[] = []

    // Inline nodes in the last block of the fragment, to be merged with the
    // destination block. If the fragment contains only one block, this will be
    // empty.
    const ends: Descendant[] = []

    let insertWhole = false
    for (const entry of Node.nodes(
      { children: fragment },
      { pass: () => insertWhole }
    )) {
      const [node, path] = entry

      // If we encounter a block that does not contain the first leaf, we're no
      // longer in the first block of the fragment.
      if (
        starting &&
        Node.isElement(node) &&
        !editor.isInline(node) &&
        !Path.isAncestor(path, firstLeafPath)
      ) {
        starting = false
      }

      insertWhole = shouldInsert(entry)
      if (insertWhole) {
        if (Node.isElement(node) && !editor.isInline(node)) {
          starting = false
          middles.push(node)
        } else if (starting) {
          starts.push(node)
        } else {
          ends.push(node)
        }
      }
    }

    const [inlineMatch] = Editor.nodes(editor, {
      at,
      match: n => Node.isText(n) || Editor.isInline(editor, n),
      mode: insertion?.inlineAffinity === 'inside' ? 'lowest' : 'highest',
      voids,
    })!

    const [, inlinePath] = inlineMatch
    const isInlineStart = Editor.isStart(editor, at, inlinePath)
    const isInlineEnd = Editor.isEnd(editor, at, inlinePath)

    const middleRef = Editor.pathRef(
      editor,
      isBlockEnd && !ends.length ? Path.next(blockPath) : blockPath
    )
    let endRef: PathRef | undefined
    let startRef: PathRef | undefined
    try {
      endRef = Editor.pathRef(
        editor,
        isInlineEnd ? Path.next(inlinePath) : inlinePath
      )

      const isSplittingAroundMiddles =
        middles.length > 0 && !isBlockStart && !isBlockEnd
      const splitBlock = ends.length > 0 || isSplittingAroundMiddles

      Transforms.splitNodes(editor, {
        at,
        match: n =>
          splitBlock
            ? Node.isElement(n) && Editor.isBlock(editor, n)
            : Node.isText(n) || Editor.isInline(editor, n),
        mode:
          splitBlock || insertion?.inlineAffinity === 'inside'
            ? 'lowest'
            : 'highest',
        always:
          splitBlock &&
          (!isBlockStart || starts.length > 0) &&
          (!isBlockEnd || ends.length > 0),
        voids,
      })

      startRef = Editor.pathRef(
        editor,
        !isInlineStart || (isInlineStart && isInlineEnd)
          ? Path.next(inlinePath)
          : inlinePath
      )

      Transforms.insertNodes(editor, starts, {
        at: startRef.current!,
        match: n => Node.isText(n) || Editor.isInline(editor, n),
        mode: 'highest',
        voids,
        batchDirty,
      })

      const replacesEmptyBlock =
        isBlockEmpty && !starts.length && middles.length > 0 && !ends.length

      if (replacesEmptyBlock && select) {
        Transforms.removeNodes(editor, { at: blockPath, voids })
      }

      Transforms.insertNodes(editor, middles, {
        at: middleRef.current!,
        match: n => Node.isElement(n) && Editor.isBlock(editor, n),
        mode: 'lowest',
        voids,
        batchDirty,
      })

      if (replacesEmptyBlock && !select) {
        Transforms.removeNodes(editor, { at: blockPath, voids })
      }

      Transforms.insertNodes(editor, ends, {
        at: endRef.current!,
        match: n => Node.isText(n) || Editor.isInline(editor, n),
        mode: 'highest',
        voids,
        batchDirty,
      })

      if (select) {
        let path

        if (ends.length > 0 && endRef.current) {
          path = Path.previous(endRef.current)
        } else if (middles.length > 0 && middleRef.current) {
          path = Path.previous(middleRef.current)
        } else if (startRef.current) {
          path = Path.previous(startRef.current)
        }

        if (path) {
          const lastInserted = Node.get(editor, path)
          const point =
            isSplittingAroundMiddles &&
            !ends.length &&
            Node.isElement(lastInserted) &&
            Editor.isVoid(editor, lastInserted)
              ? Editor.start(editor, Path.next(path))
              : Editor.end(editor, path)
          Transforms.select(editor, point)
        }
      }
    } finally {
      startRef?.unref()
      middleRef.unref()
      endRef?.unref()
    }
  })
}
