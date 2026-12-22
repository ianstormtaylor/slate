import { Editor } from 'slate'

/**
 * For each editor with a mounted `<Slate>`, a function that dispatches a state
 * update that changes nothing on screen. `withReact` runs it synchronously
 * after a change, so that React also renders the updates that effects
 * scheduled while that change committed.
 */
export const EDITOR_TO_RENDER_PENDING: WeakMap<Editor, () => void> =
  new WeakMap()
