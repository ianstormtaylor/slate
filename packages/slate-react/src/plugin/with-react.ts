import ReactDOM from 'react-dom'
import { Editor, Node, Operation } from 'slate'
import {
  withDOM,
  IS_ANDROID,
  EDITOR_TO_ELEMENT,
  EDITOR_TO_PENDING_SELECTION,
} from 'slate-dom'
import { ReactEditor } from './react-editor'
import { REACT_MAJOR_VERSION } from '../utils/environment'
import { EDITOR_TO_RENDER_PENDING } from '../utils/render-pending'
import { getChunkTreeForNode } from '../chunking'
import { EDITOR_TO_FLUSH_DEFERRED_DIFFS } from '../hooks/android-input-manager/android-input-manager'

const RERENDERING_OPERATIONS = new Set<Operation['type']>([
  'insert_node',
  'move_node',
  'remove_node',
  'set_node',
])

/**
 * `withReact` adds React and DOM specific behaviors to the editor.
 *
 * If you are using TypeScript, you must extend Slate's CustomTypes to use
 * this plugin.
 *
 * See https://docs.slatejs.org/concepts/11-typescript to learn how.
 */
export const withReact = <T extends Editor>(
  editor: T,
  clipboardFormatKey = 'x-slate-fragment'
): T & ReactEditor => {
  let e = editor as T & ReactEditor

  e = withDOM(e, clipboardFormatKey)

  const { onChange, apply, insertText } = e

  e.getChunkSize = () => null

  if (IS_ANDROID) {
    e.insertText = (text, options) => {
      // COMPAT: Android devices, specifically Samsung devices, experience cursor jumping.
      // This issue occurs when the ⁠insertText function is called immediately after typing.
      // The problem arises because typing schedules a selection change.
      // However, this selection change is only executed after the ⁠insertText function.
      // As a result, the already obsolete selection is applied, leading to incorrect
      // final cursor position.
      EDITOR_TO_PENDING_SELECTION.delete(e)

      return insertText(text, options)
    }
  }

  e.onChange = options => {
    // COMPAT: React < 18 doesn't batch `setState` hook calls, which means
    // that the children and selection can get out of sync for one render
    // pass. So we have to use this unstable API to ensure it batches them.
    // (2019/12/03)
    // https://github.com/facebook/react/issues/14259#issuecomment-439702367
    // React renders a change synchronously when it happens during an event:
    // `window.event` is still set in the microtask that calls onChange.
    // Browsers hide `window.event` inside shadow trees, so there we ask for it.
    const rendersSync =
      REACT_MAJOR_VERSION >= 18 && (isInShadowRoot(e) || hasCurrentEvent())

    const maybeBatchUpdates =
      REACT_MAJOR_VERSION < 18
        ? ReactDOM.unstable_batchedUpdates
        : rendersSync
        ? ReactDOM.flushSync
        : (callback: () => void) => callback()

    maybeBatchUpdates(() => {
      onChange(options)
    })

    // A synchronous commit runs its passive effects before it returns, and an
    // effect that sets state there (a save indicator, a character count)
    // dispatches at default priority. React counts a commit that leaves such
    // an update pending as a nested update, and resets the count only when a
    // commit leaves none. While changes arrive faster than React's scheduler
    // gets a turn (dictation, a text expander, a held key on a slow page), the
    // count grows by one per change, and React throws "Maximum update depth
    // exceeded" on the 51st. A synchronous update makes React render the
    // pending default-priority updates with it, so the count resets.
    if (rendersSync) {
      const renderPending = EDITOR_TO_RENDER_PENDING.get(e)
      if (renderPending) ReactDOM.flushSync(renderPending)
    }
  }

  // On move_node, if the chunking optimization is enabled for the parent of the
  // node being moved, add the moved node to the movedNodeKeys set of the
  // parent's chunk tree.
  e.apply = operation => {
    if (IS_ANDROID && RERENDERING_OPERATIONS.has(operation.type)) {
      EDITOR_TO_FLUSH_DEFERRED_DIFFS.get(e)?.()
    }

    if (operation.type === 'move_node') {
      const parent = Node.parent(e, operation.path)
      const chunking = !!e.getChunkSize(parent)

      if (chunking) {
        const node = Node.get(e, operation.path)
        const chunkTree = getChunkTreeForNode(e, parent)
        const key = ReactEditor.findKey(e, node)
        chunkTree.movedNodeKeys.add(key)
      }
    }

    apply(operation)
  }

  return e
}

const hasCurrentEvent = () =>
  typeof window !== 'undefined' && window.event != null

const isInShadowRoot = (editor: Editor) =>
  typeof ShadowRoot !== 'undefined' &&
  EDITOR_TO_ELEMENT.get(editor)?.getRootNode() instanceof ShadowRoot
