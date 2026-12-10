import {
  Editor,
  Element,
  Location,
  Node,
  NodeEntry,
  Range,
  Transforms,
} from '../../index'
import { TextUnit } from '../../types/types'
import { getDefaultInsertLocation } from '../../utils'

export interface TextDeleteOptions {
  at?: Location
  distance?: number
  unit?: TextUnit
  reverse?: boolean
  hanging?: boolean
  voids?: boolean
}

export interface InsertFragmentFilterOptions {
  blockEntry: NodeEntry<Element>
}

export type InsertFragmentFilter = (
  node: Node,
  options: InsertFragmentFilterOptions
) => boolean

export interface TextInsertFragmentOptions {
  select?: boolean
  at?: Location
  hanging?: boolean
  voids?: boolean
  batchDirty?: boolean
  filter?: InsertFragmentFilter
  /**
   * Keep the block structure of a fragment's first and last block when it
   * contains other blocks. Defaults to `false`, which merges those blocks into
   * the block around the insertion point and unwraps their text. When `true`,
   * a table or a list that starts or ends the fragment is inserted whole and
   * the destination block is split around it. Blocks that only contain text
   * and inline nodes keep merging.
   */
  preserveBlockContainers?: boolean
}

export interface TextInsertTextOptions {
  select?: boolean
  at?: Location
  voids?: boolean
}

export interface TextTransforms {
  /**
   * Delete content in the editor.
   */
  delete: (editor: Editor, options?: TextDeleteOptions) => void

  /**
   * Insert a fragment in the editor
   * at the specified location or (if not defined) the current selection or (if not defined) the end of the document.
   */
  insertFragment: (
    editor: Editor,
    fragment: Node[],
    options?: TextInsertFragmentOptions
  ) => void

  /**
   * Insert a string of text in the editor
   * at the specified location or (if not defined) the current selection or (if not defined) the end of the document.
   */
  insertText: (
    editor: Editor,
    text: string,
    options?: TextInsertTextOptions
  ) => void
}

// eslint-disable-next-line no-redeclare
export const TextTransforms: TextTransforms = {
  delete(editor, options) {
    editor.delete(options)
  },
  insertFragment(editor, fragment, options) {
    editor.insertFragment(fragment, options)
  },
  insertText(
    editor: Editor,
    text: string,
    options: TextInsertTextOptions = {}
  ): void {
    Editor.withoutNormalizing(editor, () => {
      const { voids = false, select = false } = options
      let { at = getDefaultInsertLocation(editor) } = options

      if (Location.isPath(at)) {
        at = Editor.range(editor, at)
      }

      if (Location.isRange(at)) {
        if (Range.isCollapsed(at)) {
          at = at.anchor
        } else {
          const end = Range.end(at)
          if (!voids && Editor.void(editor, { at: end })) {
            return
          }
          const start = Range.start(at)
          const startRef = Editor.pointRef(editor, start)
          const endRef = Editor.pointRef(editor, end)
          Transforms.delete(editor, { at, voids })
          const startPoint = startRef.unref()
          const endPoint = endRef.unref()

          at = startPoint || endPoint!
          if (options.select !== false)
            Transforms.setSelection(editor, { anchor: at, focus: at })
        }
      }

      if (
        (!voids && Editor.void(editor, { at })) ||
        Editor.elementReadOnly(editor, { at })
      ) {
        return
      }

      const endRef = select ? Editor.pointRef(editor, at) : undefined
      const { path, offset } = at
      if (text.length > 0)
        editor.apply({ type: 'insert_text', path, offset, text })
      const end = endRef?.unref()
      if (end) Transforms.select(editor, end)
    })
  },
}
