import {
  BaseEditor,
  createEditor,
  Descendant,
  Editor,
  EditorInterface,
  EditorWordOptions,
  Node,
  Path,
  Point,
  Range,
  Scrubber,
  Transforms,
} from 'slate'
import { TextDiff } from '../utils/diff-text'
import {
  closestShadowAware,
  collectShadowRoots,
  containsShadowAware,
  DOMElement,
  DOMNode,
  DOMPoint,
  DOMRange,
  DOMSelection,
  DOMStaticRange,
  DOMText,
  getComposedRanges,
  getSelection,
  hasShadowRoot,
  isAfter,
  isBefore,
  isDOMElement,
  isDOMNode,
  isDOMSelection,
  normalizeDOMPoint,
} from '../utils/dom'
import { IS_ANDROID, IS_CHROME, IS_FIREFOX } from '../utils/environment'

import { Key } from '../utils/key'
import {
  EDITOR_TO_ELEMENT,
  EDITOR_TO_KEY_TO_ELEMENT,
  EDITOR_TO_PENDING_DIFFS,
  EDITOR_TO_SCHEDULE_FLUSH,
  EDITOR_TO_WINDOW,
  ELEMENT_TO_NODE,
  IS_COMPOSING,
  IS_FOCUSED,
  IS_READ_ONLY,
  NODE_TO_INDEX,
  NODE_TO_KEY,
  NODE_TO_PARENT,
} from '../utils/weak-maps'

/**
 * A DOM-specific version of the `Editor` interface.
 * @noInheritDoc
 */
export interface DOMEditor extends BaseEditor {
  /**
   * @group Methods
   * @category Queries
   */
  hasEditableTarget: (
    editor: DOMEditor,
    target: EventTarget | null
  ) => target is DOMNode

  /**
   * @group Methods
   * @category Queries
   */
  hasSelectableTarget: (
    editor: DOMEditor,
    target: EventTarget | null
  ) => boolean

  /**
   * @group Methods
   * @category Queries
   */
  hasTarget: (
    editor: DOMEditor,
    target: EventTarget | null
  ) => target is DOMNode

  /**
   * @group Methods
   * @category Commands
   */
  insertData: (data: DataTransfer) => void

  /**
   * @group Methods
   * @category Commands
   */
  insertFragmentData: (data: DataTransfer) => boolean

  /**
   * @group Methods
   * @category Commands
   */
  insertTextData: (data: DataTransfer) => boolean

  /**
   * @group Methods
   * @category Queries
   */
  isTargetInsideNonReadonlyVoid: (
    editor: DOMEditor,
    target: EventTarget | null
  ) => boolean

  /**
   * Where DOM mapping errors are reported without throwing. Slate reports here when an element mounts and one of its children has no DOM node, usually because `renderElement` didn't render the `children` prop. The error names the element's `type` and path. The `resolve` lookups return `null` quietly, since a miss is often ordinary. By default it hands the error to the browser's `reportError`, so it shows in the console and reaches `window.onerror`. Override it to send errors to your own logging:
   *
   * ```javascript
   * const { onDOMError } = editor
   * editor.onDOMError = error => {
   *   logger.warn(error)
   *   onDOMError(error)
   * }
   * ```
   *
   * The `toDOM*` and `toSlate*` lookups still throw; use the `resolve` versions to get `null` instead.
   * @group Events
   */
  onDOMError: (error: unknown) => void

  /**
   * @group Methods
   * @category Queries
   */
  setFragmentData: (
    data: DataTransfer,
    originEvent?: 'drag' | 'copy' | 'cut'
  ) => void
}

export interface DOMEditorInterface {
  /**
   * Experimental and android specific: Get pending diffs
   */
  androidPendingDiffs(editor: Editor): TextDiff[] | undefined

  /**
   * Experimental and android specific: Flush all pending diffs and cancel composition at the next possible time.
   */
  androidScheduleFlush(editor: Editor): void

  /**
   * Blur the editor.
   */
  blur(editor: DOMEditor): void

  /**
   * Deselect the editor.
   */
  deselect(editor: DOMEditor): void

  /**
   * Find the DOM node that implements DocumentOrShadowRoot for the editor.
   */
  findDocumentOrShadowRoot(editor: DOMEditor): Document | ShadowRoot

  /**
   * Get the target range from a DOM `event`.
   *
   * The range is resolved from the event's coordinates, which can point
   * outside of the editor even when the event's target lies inside it. With
   * `suppressThrow`, `null` is returned instead of throwing in that case.
   */
  findEventRange<T extends boolean = false>(
    editor: DOMEditor,
    event: any,
    options?: { suppressThrow?: T }
  ): T extends true ? Range | null : Range

  /**
   * Find a key for a Slate node.
   */
  findKey(editor: DOMEditor, node: Node): Key

  /**
   * Find the path of Slate node.
   */
  findPath(editor: DOMEditor, node: Node): Path

  /**
   * Focus the editor.
   *
   * In tests that run in jsdom, use `DOMEditor.focus(editor)` instead of calling `focus()` on the editable element. `Editable` doesn't treat a native focus event in jsdom as a focus of the editor, partly because jsdom doesn't implement `isContentEditable`, so `DOMEditor.isFocused` and `useFocused` stay `false`. `DOMEditor.focus` sets the focused state itself.
   */
  focus(editor: DOMEditor, options?: { retries: number }): void

  /**
   * Return the host window of the current editor.
   */
  getWindow(editor: DOMEditor): Window

  /**
   * Check if a DOM node is within the editor.
   */
  hasDOMNode(
    editor: DOMEditor,
    target: DOMNode,
    options?: { editable?: boolean }
  ): boolean

  /**
   * Check if the target is editable and in the editor.
   */
  hasEditableTarget(
    editor: DOMEditor,
    target: EventTarget | null
  ): target is DOMNode

  /**
   *
   */
  hasRange(editor: DOMEditor, range: Range): boolean

  /**
   * Check if the target can be selectable
   */
  hasSelectableTarget(editor: DOMEditor, target: EventTarget | null): boolean

  /**
   * Check if the target is in the editor.
   */
  hasTarget(editor: DOMEditor, target: EventTarget | null): target is DOMNode

  /**
   * Insert data from a `DataTransfer` into the editor.
   */
  insertData(editor: DOMEditor, data: DataTransfer): void

  /**
   * Insert fragment data from a `DataTransfer` into the editor.
   */
  insertFragmentData(editor: DOMEditor, data: DataTransfer): boolean

  /**
   * Insert text data from a `DataTransfer` into the editor.
   */
  insertTextData(editor: DOMEditor, data: DataTransfer): boolean

  /**
   * Check if the user is currently composing inside the editor.
   */
  isComposing(editor: DOMEditor): boolean

  /**
   * Like {@link EditorInterface#word}, but while an input method is composing it reads the composing text from the DOM and uses the DOM caret when `at` isn't given. `text` is the word as currently shown. During a composition, `range` counts the composing characters, so it only matches the editor's value once the composition ends.
   */
  getWord(
    editor: DOMEditor,
    options?: EditorWordOptions
  ): { range: Range; text: string } | undefined

  /**
   * Check if the editor is focused.
   */
  isFocused(editor: DOMEditor): boolean

  /**
   * Check if the editor is mounted, meaning it is rendered and has a DOM element. Methods that resolve DOM nodes, such as `toDOMNode`, throw for an editor that is not mounted.
   */
  isMounted(editor: DOMEditor): boolean

  /**
   * Check if the editor is in read-only mode.
   */
  isReadOnly(editor: DOMEditor): boolean

  /**
   * Check if the target is inside void and in an non-readonly editor.
   */
  isTargetInsideNonReadonlyVoid(
    editor: DOMEditor,
    target: EventTarget | null
  ): boolean

  /**
   * Sets data from the currently selected fragment on a `DataTransfer`.
   */
  setFragmentData(
    editor: DOMEditor,
    data: DataTransfer,
    originEvent?: 'drag' | 'copy' | 'cut'
  ): void

  /**
   * Like `toDOMPoint`, but returns `null` instead of throwing. A point can be missing for ordinary reasons, for example during a React commit, before `Editable` mounts, or after `editor.children` was replaced, so a miss isn't reported.
   */
  resolveDOMPoint(editor: DOMEditor, point: Point): DOMPoint | null

  /**
   * Like `toDOMRange`, but returns `null` instead of throwing, including when either point is missing or the editor's window isn't known yet.
   */
  resolveDOMRange(editor: DOMEditor, range: Range): DOMRange | null

  /**
   * Like `findEventRange`, but returns `null` when the event doesn't map to a range in the editor.
   */
  resolveEventRange(editor: DOMEditor, event: any): Range | null

  /**
   * Like `toDOMNode`, but returns `null` when the node isn't rendered.
   */
  resolveDOMNode(editor: DOMEditor, node: Node): HTMLElement | null

  /**
   * Like `toSlateNode`, but returns `null` when the DOM node isn't inside a Slate node.
   */
  resolveSlateNode(editor: DOMEditor, domNode: DOMNode): Node | null

  /**
   * Like `toSlatePoint`, but returns `null` instead of throwing, including in the cases where `suppressThrow: true` still throws, such as before `Editable` mounts. `exactMatch` defaults to `false`.
   */
  resolveSlatePoint(
    editor: DOMEditor,
    domPoint: DOMPoint,
    options?: {
      exactMatch?: boolean
      searchDirection?: 'forward' | 'backward'
    }
  ): Point | null

  /**
   * Like `toSlateRange`, but returns `null` instead of throwing, including for a selection with no range. `exactMatch` defaults to `false`.
   */
  resolveSlateRange(
    editor: DOMEditor,
    domRange: DOMRange | DOMStaticRange | DOMSelection,
    options?: { exactMatch?: boolean }
  ): Range | null

  /**
   * Find the native DOM element from a Slate node.
   */
  toDOMNode(editor: DOMEditor, node: Node): HTMLElement

  /**
   * Find a native DOM selection point from a Slate point.
   */
  toDOMPoint(editor: DOMEditor, point: Point): DOMPoint

  /**
   * Find a native DOM range from a Slate `range`.
   *
   * Notice: the returned range will always be ordinal regardless of the direction of Slate `range` due to DOM API limit.
   *
   * there is no way to create a reverse DOM Range using Range.setStart/setEnd
   * according to https://dom.spec.whatwg.org/#concept-range-bp-set.
   */
  toDOMRange(editor: DOMEditor, range: Range): DOMRange

  /**
   * Find a Slate node from a native DOM `element`.
   */
  toSlateNode(editor: DOMEditor, domNode: DOMNode): Node

  /**
   * Find a Slate point from a DOM selection's `domNode` and `domOffset`.
   */
  toSlatePoint<T extends boolean>(
    editor: DOMEditor,
    domPoint: DOMPoint,
    options: {
      exactMatch: boolean
      suppressThrow: T
      /**
       * The direction to search for Slate leaf nodes if `domPoint` is
       * non-editable and non-void.
       */
      searchDirection?: 'forward' | 'backward'
    }
  ): T extends true ? Point | null : Point

  /**
   * Find a Slate range from a DOM range or selection.
   */
  toSlateRange<T extends boolean>(
    editor: DOMEditor,
    domRange: DOMRange | DOMStaticRange | DOMSelection,
    options: {
      exactMatch: boolean
      suppressThrow: T
    }
  ): T extends true ? Range | null : Range
}

// eslint-disable-next-line no-redeclare
export const DOMEditor: DOMEditorInterface = {
  androidPendingDiffs: editor => EDITOR_TO_PENDING_DIFFS.get(editor),

  androidScheduleFlush: editor => {
    EDITOR_TO_SCHEDULE_FLUSH.get(editor)?.()
  },

  blur: editor => {
    const el = DOMEditor.toDOMNode(editor, editor)
    const root = DOMEditor.findDocumentOrShadowRoot(editor)
    IS_FOCUSED.set(editor, false)

    if (root.activeElement === el) {
      el.blur()
    }
  },

  deselect: editor => {
    const { selection } = editor
    const root = DOMEditor.findDocumentOrShadowRoot(editor)
    const domSelection = getSelection(root)

    if (domSelection && domSelection.rangeCount > 0) {
      domSelection.removeAllRanges()
    }

    if (selection) {
      Transforms.deselect(editor)
    }
  },

  findDocumentOrShadowRoot: editor => {
    const el = DOMEditor.toDOMNode(editor, editor)
    const root = el.getRootNode()

    if (root instanceof Document || root instanceof ShadowRoot) {
      return root
    }

    return el.ownerDocument
  },

  findEventRange: <T extends boolean = false>(
    editor: DOMEditor,
    event: any,
    options: { suppressThrow?: T } = {}
  ): T extends true ? Range | null : Range => {
    const { suppressThrow = false } = options

    if ('nativeEvent' in event) {
      event = event.nativeEvent
    }

    const { clientX: x, clientY: y } = event

    if (x == null || y == null) {
      if (suppressThrow) {
        return null as T extends true ? Range | null : Range
      }
      throw new Error(`Cannot resolve a Slate range from a DOM event: ${event}`)
    }

    let root: Document | ShadowRoot
    try {
      root = DOMEditor.findDocumentOrShadowRoot(editor)
    } catch (e) {
      if (suppressThrow) {
        return null as T extends true ? Range | null : Range
      }
      throw e
    }

    const composedPath = event.composedPath?.()
    const target =
      composedPath?.find(
        (node: EventTarget) => isDOMNode(node) && node.getRootNode() === root
      ) ?? event.target

    let node
    try {
      node = DOMEditor.toSlateNode(editor, target)
    } catch (e) {
      if (suppressThrow) {
        return null as T extends true ? Range | null : Range
      }
      throw e
    }
    let path
    try {
      path = DOMEditor.findPath(editor, node)
    } catch (e) {
      if (suppressThrow) {
        return null as T extends true ? Range | null : Range
      }
      throw e
    }

    // If the drop target is inside a void node, move it into either the
    // next or previous node, depending on which side the `x` and `y`
    // coordinates are closest to.
    if (Node.isElement(node) && Editor.isVoid(editor, node)) {
      const rect = (
        isDOMElement(target) ? target : target.parentElement
      ).getBoundingClientRect()
      const isPrev = editor.isInline(node)
        ? x - rect.left < rect.left + rect.width - x
        : y - rect.top < rect.top + rect.height - y

      const edge = Editor.point(editor, path, {
        edge: isPrev ? 'start' : 'end',
      })
      const point = isPrev
        ? Editor.before(editor, edge)
        : Editor.after(editor, edge)

      if (point) {
        const range = Editor.range(editor, point)
        return range as T extends true ? Range | null : Range
      }
    }

    // Else resolve a range from the caret position where the drop occurred.
    let domRange
    const { document } = DOMEditor.getWindow(editor)
    const shadowRoot = root instanceof ShadowRoot ? root : null

    const rangeFromCaretPosition = (position: CaretPosition | null) => {
      if (!position) {
        return null
      }

      const range = document.createRange()
      range.setStart(position.offsetNode, position.offset)
      range.setEnd(position.offsetNode, position.offset)
      return range
    }

    if (shadowRoot && document.caretPositionFromPoint) {
      domRange = rangeFromCaretPosition(
        document.caretPositionFromPoint(x, y, {
          shadowRoots: [shadowRoot],
        })
      )
    } else if (document.caretRangeFromPoint) {
      // COMPAT: In Firefox, `caretRangeFromPoint` doesn't exist. (2016/07/25)
      domRange = document.caretRangeFromPoint(x, y)
    } else {
      domRange = rangeFromCaretPosition(document.caretPositionFromPoint(x, y))
    }

    if (!domRange) {
      if (suppressThrow) {
        return null as T extends true ? Range | null : Range
      }
      throw new Error(`Cannot resolve a Slate range from a DOM event: ${event}`)
    }

    // Resolve a Slate range from the DOM range.
    const range = DOMEditor.toSlateRange(editor, domRange, {
      exactMatch: false,
      suppressThrow,
    })
    return range as T extends true ? Range | null : Range
  },

  findKey: (editor, node) => {
    let key = NODE_TO_KEY.get(node)

    if (!key) {
      key = new Key()
      NODE_TO_KEY.set(node, key)
    }

    return key
  },

  findPath: (editor, node) => {
    const path: Path = []
    let child = node

    while (true) {
      const parent = NODE_TO_PARENT.get(child)

      if (parent == null) {
        if (child === editor) {
          return path
        } else {
          break
        }
      }

      const i = NODE_TO_INDEX.get(child)

      if (i == null || parent.children[i] !== child) {
        break
      }

      path.unshift(i)
      child = parent
    }

    const found = Node.findPath(editor, node)

    if (found) {
      return found
    }

    throw new Error(
      `Unable to find the path for Slate node: ${Scrubber.stringify(node)}`
    )
  },

  focus: (editor, options = { retries: 5 }) => {
    // Return if already focused
    if (IS_FOCUSED.get(editor)) {
      return
    }

    // Return if no dom node is associated with the editor, which means the editor is not yet mounted
    // or has been unmounted. This can happen especially, while retrying to focus the editor.
    if (!DOMEditor.isMounted(editor)) {
      return
    }

    // Retry setting focus if the editor has pending operations.
    // The DOM (selection) is unstable while changes are applied.
    // Retry until retries are exhausted or editor is focused.
    if (options.retries <= 0) {
      throw new Error(
        'Could not set focus, editor seems stuck with pending operations'
      )
    }
    if (editor.operations.length > 0) {
      setTimeout(() => {
        DOMEditor.focus(editor, { retries: options.retries - 1 })
      }, 10)
      return
    }

    const el = DOMEditor.toDOMNode(editor, editor)
    const root = DOMEditor.findDocumentOrShadowRoot(editor)
    if (root.activeElement !== el) {
      const selection = editor.selection
      const domRange =
        selection && (root instanceof Document || root instanceof ShadowRoot)
          ? DOMEditor.toDOMRange(editor, selection)
          : null
      // Create a new selection in the top of the document if missing
      if (!selection) {
        Transforms.select(editor, Editor.start(editor, []))
      }
      // IS_FOCUSED should be set before calling el.focus() to ensure that
      // FocusedContext is updated to the correct value
      IS_FOCUSED.set(editor, true)
      el.focus({ preventScroll: true })
      // Ensure that the DOM selection state is set to the editor's selection
      if (domRange && selection) {
        const domSelection = getSelection(root)
        if (typeof domSelection?.setBaseAndExtent === 'function') {
          const isBackward = Range.isBackward(selection)
          domSelection.setBaseAndExtent(
            isBackward ? domRange.endContainer : domRange.startContainer,
            isBackward ? domRange.endOffset : domRange.startOffset,
            isBackward ? domRange.startContainer : domRange.endContainer,
            isBackward ? domRange.startOffset : domRange.endOffset
          )
        } else {
          domSelection?.removeAllRanges()
          domSelection?.addRange(domRange)
        }
      }
    }
  },

  getWindow: editor => {
    const window = EDITOR_TO_WINDOW.get(editor)
    if (!window) {
      throw new Error('Unable to find a host window element for this editor')
    }
    return window
  },

  hasDOMNode: (editor, target, options = {}) => {
    const { editable = false } = options

    if (!DOMEditor.isMounted(editor)) {
      return false
    }

    const editorEl = DOMEditor.toDOMNode(editor, editor)

    let targetEl

    // COMPAT: In Firefox, reading `target.nodeType` will throw an error if
    // target is originating from an internal "restricted" element (e.g. a
    // stepper arrow on a number input). (2018/05/04)
    // https://github.com/ianstormtaylor/slate/issues/1819
    try {
      targetEl = (
        isDOMElement(target) ? target : target.parentElement
      ) as HTMLElement
    } catch (err) {
      if (
        err instanceof Error &&
        !err.message.includes('Permission denied to access property "nodeType"')
      ) {
        throw err
      }
    }

    if (
      !targetEl ||
      closestShadowAware(targetEl, '[data-slate-editor]') !== editorEl
    ) {
      return false
    }

    const editableElement = closestShadowAware(
      targetEl,
      '[contenteditable="true" i], [contenteditable=""], [contenteditable="plaintext-only" i]'
    )
    const nonEditableAncestor =
      editableElement && editableElement !== editorEl
        ? closestShadowAware(editableElement, '[contenteditable="false" i]')
        : null

    if (
      nonEditableAncestor &&
      nonEditableAncestor !== editorEl &&
      closestShadowAware(nonEditableAncestor, '[data-slate-editor]') ===
        editorEl
    ) {
      const slateText =
        closestShadowAware(targetEl, '[data-slate-node="text"]') ??
        editableElement?.querySelector('[data-slate-node="text"]')

      if (
        !slateText ||
        !editableElement?.contains(slateText) ||
        closestShadowAware(slateText, '[data-slate-editor]') !== editorEl
      ) {
        return false
      }
    }

    return !editable || targetEl.isContentEditable
      ? true
      : (typeof targetEl.isContentEditable === 'boolean' && // isContentEditable exists only on HTMLElement, and on other nodes it will be undefined
          // this is the core logic that lets you know you got the right editor.selection instead of null when editor is contenteditable="false"(readOnly)
          closestShadowAware(targetEl, '[contenteditable="false"]') ===
            editorEl) ||
          !!targetEl.getAttribute('data-slate-zero-width')
  },

  hasEditableTarget: (editor, target): target is DOMNode =>
    isDOMNode(target) &&
    DOMEditor.hasDOMNode(editor, target, { editable: true }),

  hasRange: (editor, range) => {
    if (typeof editor.hasRange === 'function') {
      return editor.hasRange(range)
    }

    const { anchor, focus } = range
    return (
      Editor.hasPath(editor, anchor.path) && Editor.hasPath(editor, focus.path)
    )
  },

  hasSelectableTarget: (editor, target) =>
    DOMEditor.hasEditableTarget(editor, target) ||
    DOMEditor.isTargetInsideNonReadonlyVoid(editor, target),

  hasTarget: (editor, target): target is DOMNode =>
    isDOMNode(target) && DOMEditor.hasDOMNode(editor, target),

  insertData: (editor, data) => {
    editor.insertData(data)
  },

  insertFragmentData: (editor, data) => editor.insertFragmentData(data),

  insertTextData: (editor, data) => editor.insertTextData(data),

  isComposing: editor => {
    return !!IS_COMPOSING.get(editor)
  },

  getWord: (editor, options = {}) => {
    if (typeof Editor.word !== 'function') {
      throw new Error('DOMEditor.getWord needs slate 0.136.0 or later')
    }

    const composing = DOMEditor.isComposing(editor)
      ? getComposingView(editor)
      : undefined
    const view = composing?.view ?? editor
    const range = Editor.word(view, {
      ...options,
      at: options.at ?? composing?.point,
    })

    return range && { range, text: Editor.string(view, range) }
  },

  isFocused: editor => !!IS_FOCUSED.get(editor),

  isMounted: editor => !!EDITOR_TO_ELEMENT.get(editor),

  isReadOnly: editor => !!IS_READ_ONLY.get(editor),

  isTargetInsideNonReadonlyVoid: (editor, target) => {
    if (IS_READ_ONLY.get(editor)) return false
    if (!DOMEditor.hasTarget(editor, target)) return false

    const slateNode = DOMEditor.toSlateNode(editor, target)
    return Node.isElement(slateNode) && Editor.isVoid(editor, slateNode)
  },

  setFragmentData: (editor, data, originEvent) =>
    editor.setFragmentData(data, originEvent),

  toDOMNode: (editor, node) => {
    const domNode = DOMEditor.resolveDOMNode(editor, node)

    if (!domNode) {
      throw new Error(
        `Cannot resolve a DOM node from Slate node: ${Scrubber.stringify(node)}`
      )
    }

    return domNode
  },

  resolveDOMPoint: (editor, point) => {
    if (!Node.has(editor, point.path)) {
      return null
    }

    const el = EDITOR_TO_KEY_TO_ELEMENT.get(editor)?.get(
      DOMEditor.findKey(editor, Node.get(editor, point.path))
    )
    return el ? findDOMPointInElement(editor, el, point) : null
  },

  resolveDOMRange: (editor, range) => {
    const domAnchor = DOMEditor.resolveDOMPoint(editor, range.anchor)

    if (!domAnchor) {
      return null
    }

    const domFocus = Range.isCollapsed(range)
      ? domAnchor
      : DOMEditor.resolveDOMPoint(editor, range.focus)
    const window =
      EDITOR_TO_WINDOW.get(editor) ?? domAnchor[0].ownerDocument?.defaultView

    if (!domFocus || !window) {
      return null
    }

    try {
      return createDOMRange(
        window,
        domAnchor,
        domFocus,
        Range.isBackward(range)
      )
    } catch {
      return null
    }
  },

  resolveEventRange: (editor, event) =>
    DOMEditor.findEventRange(editor, event, { suppressThrow: true }),

  resolveDOMNode: (editor, node) =>
    (node === editor
      ? EDITOR_TO_ELEMENT.get(editor)
      : EDITOR_TO_KEY_TO_ELEMENT.get(editor)?.get(
          DOMEditor.findKey(editor, node)
        )) ?? null,

  resolveSlateNode: (editor, domNode) => {
    const domEl = closestSlateElement(domNode)

    return (domEl && ELEMENT_TO_NODE.get(domEl)) ?? null
  },

  resolveSlatePoint: (editor, domPoint, options = {}) => {
    try {
      return DOMEditor.toSlatePoint(editor, domPoint, {
        exactMatch: options.exactMatch ?? false,
        searchDirection: options.searchDirection,
        suppressThrow: true,
      })
    } catch {
      return null
    }
  },

  resolveSlateRange: (editor, domRange, options = {}) => {
    try {
      return DOMEditor.toSlateRange(editor, domRange, {
        exactMatch: options.exactMatch ?? false,
        suppressThrow: true,
      })
    } catch {
      return null
    }
  },

  toDOMPoint: (editor, point) => {
    const [node] = Editor.node(editor, point.path)
    const el = DOMEditor.toDOMNode(editor, node)
    const domPoint = findDOMPointInElement(editor, el, point)

    if (!domPoint) {
      throw new Error(unresolvedPointMessage(point))
    }

    return domPoint
  },

  toDOMRange: (editor, range) => {
    const { anchor, focus } = range
    const domAnchor = DOMEditor.toDOMPoint(editor, anchor)
    const domFocus = Range.isCollapsed(range)
      ? domAnchor
      : DOMEditor.toDOMPoint(editor, focus)

    return createDOMRange(
      DOMEditor.getWindow(editor),
      domAnchor,
      domFocus,
      Range.isBackward(range)
    )
  },

  toSlateNode: (editor, domNode) => {
    const domEl = closestSlateElement(domNode)
    const node = domEl ? ELEMENT_TO_NODE.get(domEl) : null

    if (!node) {
      throw new Error(`Cannot resolve a Slate node from DOM node: ${domEl}`)
    }

    return node
  },

  toSlatePoint: <T extends boolean>(
    editor: DOMEditor,
    domPoint: DOMPoint,
    options: {
      exactMatch: boolean
      suppressThrow: T
      searchDirection?: 'forward' | 'backward'
    }
  ): T extends true ? Point | null : Point => {
    const { exactMatch, suppressThrow } = options
    const [nearestNode, nearestOffset] = exactMatch
      ? domPoint
      : normalizeDOMPoint(domPoint)
    const { parentNode } = nearestNode
    let searchDirection = options.searchDirection
    let textNode: DOMElement | null = null
    let offset = 0

    if (isDOMElement(parentNode)) {
      const editorEl = DOMEditor.toDOMNode(editor, editor)
      const potentialVoidNode = parentNode.closest('[data-slate-void="true"]')
      // Need to ensure that the closest void node is actually a void node
      // within this editor, and not a void node within some parent editor. This can happen
      // if this editor is within a void node of another editor ("nested editors", like in
      // the "Editable Voids" example on the docs site).
      const voidNode =
        potentialVoidNode && containsShadowAware(editorEl, potentialVoidNode)
          ? potentialVoidNode
          : null
      const potentialNonEditableNode = parentNode.closest(
        '[contenteditable="false"]'
      )
      const nonEditableNode =
        potentialNonEditableNode &&
        containsShadowAware(editorEl, potentialNonEditableNode)
          ? potentialNonEditableNode
          : null
      let leafNode = parentNode.closest('[data-slate-leaf]')
      let domNode: DOMElement | null = null

      // Calculate how far into the text node the `nearestNode` is, so that we
      // can determine what the offset relative to the text node is.
      if (leafNode) {
        textNode = leafNode.closest('[data-slate-node="text"]')

        if (textNode) {
          const window = DOMEditor.getWindow(editor)
          const range = window.document.createRange()
          range.setStart(textNode, 0)
          range.setEnd(
            nearestNode,
            parentNode.hasAttribute('data-slate-trailing') &&
              nearestNode === parentNode.lastChild &&
              nearestNode.textContent === '\n'
              ? 0
              : nearestOffset
          )

          const contents = range.cloneContents()
          const removals = [
            ...Array.prototype.slice.call(
              contents.querySelectorAll('[data-slate-zero-width]')
            ),
            ...Array.prototype.slice.call(
              contents.querySelectorAll('[contenteditable=false]')
            ),
          ]

          removals.forEach(el => {
            // COMPAT: While composing at the start of a text node, some keyboards put
            // the text content inside the zero width space.
            if (
              IS_ANDROID &&
              !exactMatch &&
              el.hasAttribute('data-slate-zero-width') &&
              el.textContent.length > 0 &&
              el.textContext !== '\uFEFF'
            ) {
              if (el.textContent.startsWith('\uFEFF')) {
                el.textContent = el.textContent.slice(1)
              }

              return
            }

            el!.parentNode!.removeChild(el)
          })

          // COMPAT: Edge has a bug where Range.prototype.toString() will
          // convert \n into \r\n. The bug causes a loop when slate-dom
          // attempts to reposition its cursor to match the native position. Use
          // textContent.length instead.
          // https://developer.microsoft.com/en-us/microsoft-edge/platform/issues/10291116/
          offset = contents.textContent!.length
          domNode = textNode
        }
      } else if (voidNode) {
        // For void nodes, the element with the offset key will be a cousin, not an
        // ancestor, so find it by going down from the nearest void parent and taking the
        // first one that isn't inside a nested editor.
        const leafNodes = voidNode.querySelectorAll('[data-slate-leaf]')
        for (let index = 0; index < leafNodes.length; index++) {
          const current = leafNodes[index]
          if (DOMEditor.hasDOMNode(editor, current)) {
            leafNode = current
            break
          }
        }

        // COMPAT: In read-only editors the leaf is not rendered.
        if (!leafNode) {
          offset = 1
        } else {
          textNode = leafNode.closest('[data-slate-node="text"]')!
          domNode = leafNode
          offset = domNode.textContent!.length
          domNode.querySelectorAll('[data-slate-zero-width]').forEach(el => {
            offset -= el.textContent!.length
          })
        }
      } else if (nonEditableNode) {
        // Find the edge of the nearest leaf in `searchDirection`
        const getLeafNodes = (node: DOMElement | null | undefined) =>
          node
            ? node.querySelectorAll(
                // Exclude leaf nodes in nested editors
                '[data-slate-leaf]:not(:scope [data-slate-editor] [data-slate-leaf])'
              )
            : []
        const elementNode = nonEditableNode.closest(
          '[data-slate-node="element"]'
        )

        if (searchDirection === 'backward' || !searchDirection) {
          const leafNodes = [
            ...getLeafNodes(elementNode?.previousElementSibling),
            ...getLeafNodes(elementNode),
          ]

          leafNode =
            leafNodes.findLast(leaf => isBefore(nonEditableNode, leaf)) ?? null

          if (leafNode) {
            searchDirection = 'backward'
          }
        }

        if (searchDirection === 'forward' || !searchDirection) {
          const leafNodes = [
            ...getLeafNodes(elementNode),
            ...getLeafNodes(elementNode?.nextElementSibling),
          ]

          leafNode =
            leafNodes.find(leaf => isAfter(nonEditableNode, leaf)) ?? null

          if (leafNode) {
            searchDirection = 'forward'
          }
        }

        if (leafNode) {
          textNode = leafNode.closest('[data-slate-node="text"]')!
          domNode = leafNode
          if (searchDirection === 'forward') {
            offset = 0
          } else {
            offset = domNode.textContent!.length
            domNode.querySelectorAll('[data-slate-zero-width]').forEach(el => {
              offset -= el.textContent!.length
            })
          }
        }
      }

      if (
        domNode &&
        offset === domNode.textContent!.length &&
        // COMPAT: Android IMEs might remove the zero width space while composing,
        // and we don't add it for line-breaks.
        IS_ANDROID &&
        domNode.getAttribute('data-slate-zero-width') === 'z' &&
        domNode.textContent?.startsWith('\uFEFF') &&
        // COMPAT: If the parent node is a Slate zero-width space, editor is
        // because the text node should have no characters. However, during IME
        // composition the ASCII characters will be prepended to the zero-width
        // space, so subtract 1 from the offset to account for the zero-width
        // space character.
        (parentNode.hasAttribute('data-slate-zero-width') ||
          // COMPAT: In Firefox, `range.cloneContents()` returns an extra trailing '\n'
          // when the document ends with a new-line character. This results in the offset
          // length being off by one, so we need to subtract one to account for this.
          (IS_FIREFOX && domNode.textContent?.endsWith('\n\n')))
      ) {
        offset--
      }
    }

    if (IS_ANDROID && isDOMElement(parentNode) && !textNode && !exactMatch) {
      const node = parentNode.hasAttribute('data-slate-node')
        ? parentNode
        : parentNode.closest('[data-slate-node]')

      if (node && DOMEditor.hasDOMNode(editor, node, { editable: true })) {
        const slateNode = DOMEditor.toSlateNode(editor, node)
        let nodePath
        try {
          nodePath = DOMEditor.findPath(editor, slateNode)
        } catch (e) {
          if (suppressThrow) {
            return null as T extends true ? Point | null : Point
          }
          throw e
        }
        let { path, offset } = Editor.start(editor, nodePath)

        if (!node.querySelector('[data-slate-leaf]')) {
          offset = nearestOffset
        }

        return { path, offset } as T extends true ? Point | null : Point
      }
    }

    if (!textNode) {
      if (suppressThrow) {
        return null as T extends true ? Point | null : Point
      }
      throw new Error(
        `Cannot resolve a Slate point from DOM point: ${domPoint}`
      )
    }

    // COMPAT: If someone is clicking from one Slate editor into another,
    // the select event fires twice, once for the old editor's `element`
    // first, and then afterwards for the correct `element`. (2017/03/03)
    let slateNode
    try {
      slateNode = DOMEditor.toSlateNode(editor, textNode!)
    } catch (e) {
      if (suppressThrow) {
        return null as T extends true ? Point | null : Point
      }
      throw e
    }
    let path
    try {
      path = DOMEditor.findPath(editor, slateNode)
    } catch (e) {
      if (suppressThrow) {
        return null as T extends true ? Point | null : Point
      }
      throw e
    }
    return { path, offset } as T extends true ? Point | null : Point
  },

  toSlateRange: <T extends boolean>(
    editor: DOMEditor,
    domRange: DOMRange | DOMStaticRange | DOMSelection,
    options: {
      exactMatch: boolean
      suppressThrow: T
    }
  ): T extends true ? Range | null : Range => {
    const { exactMatch, suppressThrow } = options
    const composed = resolveComposedRangeEndpoints(editor, domRange)
    const el = composed
      ? null
      : isDOMSelection(domRange)
      ? domRange.anchorNode
      : domRange.startContainer
    let anchorNode: DOMNode | null | undefined = composed?.anchorNode
    let anchorOffset = composed?.anchorOffset
    let focusNode: DOMNode | null | undefined = composed?.focusNode
    let focusOffset = composed?.focusOffset
    let isCollapsed = composed?.isCollapsed

    if (el) {
      if (isDOMSelection(domRange)) {
        // COMPAT: In firefox the normal seletion way does not work
        // (https://github.com/ianstormtaylor/slate/pull/5486#issue-1820720223)
        if (IS_FIREFOX && domRange.rangeCount > 1) {
          focusNode = domRange.focusNode // Focus node works fine
          const firstRange = domRange.getRangeAt(0)
          const lastRange = domRange.getRangeAt(domRange.rangeCount - 1)

          // Here we are in the contenteditable mode of a table in firefox
          if (
            focusNode instanceof HTMLTableRowElement &&
            firstRange.startContainer instanceof HTMLTableRowElement &&
            lastRange.startContainer instanceof HTMLTableRowElement
          ) {
            // HTMLElement, because Element is a slate element
            function getLastChildren(element: HTMLElement): HTMLElement {
              if (element.childElementCount > 0) {
                return getLastChildren(<HTMLElement>element.children[0])
              } else {
                return element
              }
            }

            const firstNodeRow = <HTMLTableRowElement>firstRange.startContainer
            const lastNodeRow = <HTMLTableRowElement>lastRange.startContainer

            // This should never fail as "The HTMLElement interface represents any HTML element."
            const firstNode = getLastChildren(
              <HTMLElement>firstNodeRow.children[firstRange.startOffset]
            )
            const lastNode = getLastChildren(
              <HTMLElement>lastNodeRow.children[lastRange.startOffset]
            )

            // Zero, as we always take the right one as the anchor point
            focusOffset = 0

            if (lastNode.childNodes.length > 0) {
              anchorNode = lastNode.childNodes[0]
            } else {
              anchorNode = lastNode
            }

            if (firstNode.childNodes.length > 0) {
              focusNode = firstNode.childNodes[0]
            } else {
              focusNode = firstNode
            }

            if (lastNode instanceof HTMLElement) {
              anchorOffset = (<HTMLElement>lastNode).innerHTML.length
            } else {
              // Fallback option
              anchorOffset = 0
            }
          } else {
            // This is the read only mode of a firefox table
            // Right to left
            if (firstRange.startContainer === focusNode) {
              anchorNode = lastRange.endContainer
              anchorOffset = lastRange.endOffset
              focusOffset = firstRange.startOffset
            } else {
              // Left to right
              anchorNode = firstRange.startContainer
              anchorOffset = firstRange.endOffset
              focusOffset = lastRange.startOffset
            }
          }
        } else {
          anchorNode = domRange.anchorNode
          anchorOffset = domRange.anchorOffset
          focusNode = domRange.focusNode
          focusOffset = domRange.focusOffset
        }

        // COMPAT: There's a bug in chrome that always returns `true` for
        // `isCollapsed` for a Selection that comes from a ShadowRoot.
        // (2020/08/08)
        // https://bugs.chromium.org/p/chromium/issues/detail?id=447523
        // IsCollapsed might not work in firefox, but this will
        if ((IS_CHROME && hasShadowRoot(anchorNode)) || IS_FIREFOX) {
          isCollapsed =
            domRange.anchorNode === domRange.focusNode &&
            domRange.anchorOffset === domRange.focusOffset
        } else {
          isCollapsed = domRange.isCollapsed
        }
      } else {
        anchorNode = domRange.startContainer
        anchorOffset = domRange.startOffset
        focusNode = domRange.endContainer
        focusOffset = domRange.endOffset
        isCollapsed = domRange.collapsed
      }
    }
    if (
      anchorNode == null ||
      focusNode == null ||
      anchorOffset == null ||
      focusOffset == null
    ) {
      throw new Error(
        `Cannot resolve a Slate range from DOM range: ${domRange}`
      )
    }

    // COMPAT: Firefox sometimes includes an extra \n (rendered by TextString
    // when isTrailing is true) in the focusOffset, resulting in an invalid
    // Slate point. (2023/11/01)
    if (
      IS_FIREFOX &&
      !focusNode.parentElement?.hasAttribute('data-slate-trailing') &&
      focusNode.textContent?.endsWith('\n\n') &&
      focusOffset === focusNode.textContent.length
    ) {
      focusOffset--
    }

    const anchor = DOMEditor.toSlatePoint(editor, [anchorNode, anchorOffset], {
      exactMatch,
      suppressThrow,
    })
    if (!anchor) {
      return null as T extends true ? Range | null : Range
    }

    const focusBeforeAnchor =
      isBefore(anchorNode, focusNode) ||
      (anchorNode === focusNode && focusOffset < anchorOffset)
    const focus = isCollapsed
      ? anchor
      : DOMEditor.toSlatePoint(editor, [focusNode, focusOffset], {
          exactMatch,
          suppressThrow,
          searchDirection: focusBeforeAnchor ? 'forward' : 'backward',
        })
    if (!focus) {
      return null as T extends true ? Range | null : Range
    }

    let range: Range = { anchor: anchor as Point, focus: focus as Point }
    // if the selection is a hanging range that ends in a void
    // and the DOM focus is an Element
    // (meaning that the selection ends before the element)
    // unhang the range to avoid mistakenly including the void
    if (
      Range.isExpanded(range) &&
      Range.isForward(range) &&
      isDOMElement(focusNode) &&
      !focusNode.closest('[data-slate-void="true"]') &&
      Editor.void(editor, { at: range.focus, mode: 'highest' })
    ) {
      range = Editor.unhangRange(editor, range, { voids: true })
    }

    return range as unknown as T extends true ? Range | null : Range
  },
}

const replaceText = (
  nodes: Descendant[],
  path: Path,
  text: string
): Descendant[] =>
  nodes.map((node, index) => {
    if (index !== path[0]) {
      return node
    }

    if (path.length === 1) {
      return { ...node, text }
    }

    return {
      ...node,
      children: replaceText(
        (node as { children: Descendant[] }).children,
        path.slice(1),
        text
      ),
    }
  })

const getShadowAwareFocusPoint = (
  root: Document | ShadowRoot
): DOMPoint | null => {
  if (root instanceof ShadowRoot) {
    const docSelection = root.ownerDocument.getSelection()
    if (typeof docSelection?.getComposedRanges === 'function') {
      const ranges = getComposedRanges(docSelection, collectShadowRoots(root))
      if (ranges.length === 0) {
        return null
      }
      const range = ranges[0]
      return docSelection.direction === 'backward'
        ? [range.startContainer, range.startOffset]
        : [range.endContainer, range.endOffset]
    }
  }
  const domSelection = getSelection(root)
  if (!domSelection?.focusNode) {
    return null
  }
  return [domSelection.focusNode, domSelection.focusOffset]
}

const getComposingView = (editor: DOMEditor) => {
  const focusPoint = getShadowAwareFocusPoint(
    DOMEditor.findDocumentOrShadowRoot(editor)
  )
  if (!focusPoint) {
    return undefined
  }

  const point = DOMEditor.toSlatePoint(editor, focusPoint, {
    exactMatch: false,
    suppressThrow: true,
  })

  if (!point) {
    return undefined
  }

  const textElement = DOMEditor.toDOMNode(editor, Node.get(editor, point.path))
  const text = (textElement.textContent ?? '').replace(/\uFEFF/g, '')
  const view = createEditor()
  view.isInline = editor.isInline
  view.isVoid = editor.isVoid
  view.children = replaceText(editor.children, point.path, text)

  return { view, point }
}

const closestSlateElement = (domNode: DOMNode) => {
  const domEl = isDOMElement(domNode) ? domNode : domNode.parentElement

  return domEl?.hasAttribute('data-slate-node')
    ? (domEl as HTMLElement)
    : domEl?.closest<HTMLElement>('[data-slate-node]') ?? null
}

const unresolvedPointMessage = (point: Point) =>
  `Cannot resolve a DOM point from Slate point: ${Scrubber.stringify(point)}`

const findDOMPointInElement = (
  editor: DOMEditor,
  el: HTMLElement,
  point: Point
): DOMPoint | null => {
  let domPoint: DOMPoint | null = null

  // If we're inside a void node, force the offset to 0, otherwise the zero
  // width spacing character will result in an incorrect offset of 1
  if (Editor.void(editor, { at: point })) {
    point = { path: point.path, offset: 0 }
  }

  // For each leaf, we need to isolate its content, which means filtering
  // to its direct text and zero-width spans. (We have to filter out any
  // other siblings that may have been rendered alongside them.)
  const selector = `[data-slate-string], [data-slate-zero-width]`
  const texts = Array.from(el.querySelectorAll(selector))
  let start = 0

  for (let i = 0; i < texts.length; i++) {
    const text = texts[i]
    const domNode = text.childNodes[0] as HTMLElement

    if (domNode == null || domNode.textContent == null) {
      continue
    }

    const { length } = domNode.textContent
    const attr = text.getAttribute('data-slate-length')
    const trueLength = attr == null ? length : parseInt(attr, 10)
    const end = start + trueLength

    // Prefer putting the selection inside the mark placeholder to ensure
    // composed text is displayed with the correct marks.
    const nextText = texts[i + 1]
    if (
      point.offset === end &&
      nextText?.hasAttribute('data-slate-mark-placeholder')
    ) {
      const domText = nextText.childNodes[0]

      domPoint = [
        // COMPAT: If we don't explicitly set the dom point to be on the actual
        // dom text element, chrome will put the selection behind the actual dom
        // text element, causing domRange.getBoundingClientRect() calls on a collapsed
        // selection to return incorrect zero values (https://bugs.chromium.org/p/chromium/issues/detail?id=435438)
        // which will cause issues when scrolling to it.
        domText instanceof DOMText ? domText : nextText,
        nextText.textContent?.startsWith('\uFEFF') ? 1 : 0,
      ]
      break
    }

    if (point.offset <= end) {
      const offset = Math.min(length, Math.max(0, point.offset - start))
      domPoint =
        offset === length && text.hasAttribute('data-slate-trailing')
          ? [text.lastChild!, 0]
          : [domNode, offset]
      break
    }

    start = end
  }

  return domPoint
}

const createDOMRange = (
  window: Window,
  domAnchor: DOMPoint,
  domFocus: DOMPoint,
  isBackward: boolean
): DOMRange => {
  const domRange = window.document.createRange()
  const [startNode, startOffset] = isBackward ? domFocus : domAnchor
  const [endNode, endOffset] = isBackward ? domAnchor : domFocus

  // A slate Point at zero-width Leaf always has an offset of 0 but a native DOM selection at
  // zero-width node has an offset of 1 so we have to check if we are in a zero-width node and
  // adjust the offset accordingly.
  const startEl = (
    isDOMElement(startNode) ? startNode : startNode.parentElement
  ) as HTMLElement
  const isStartAtZeroWidth = !!startEl.getAttribute('data-slate-zero-width')
  const endEl = (
    isDOMElement(endNode) ? endNode : endNode.parentElement
  ) as HTMLElement
  const isEndAtZeroWidth = !!endEl.getAttribute('data-slate-zero-width')

  domRange.setStart(startNode, isStartAtZeroWidth ? 1 : startOffset)
  domRange.setEnd(endNode, isEndAtZeroWidth ? 1 : endOffset)
  return domRange
}

const resolveComposedRangeEndpoints = (
  editor: DOMEditor,
  domRange: DOMRange | DOMStaticRange | DOMSelection
) => {
  if (!isDOMSelection(domRange) || (IS_FIREFOX && domRange.rangeCount > 1)) {
    return null
  }
  const root = DOMEditor.isMounted(editor)
    ? DOMEditor.findDocumentOrShadowRoot(editor)
    : null
  if (!(root instanceof ShadowRoot)) {
    return null
  }
  const ranges = getComposedRanges(domRange, collectShadowRoots(root))
  if (ranges.length === 0) {
    return null
  }
  const range = ranges[0]

  const [anchorNode, anchorOffset, focusNode, focusOffset] =
    domRange.direction === 'backward'
      ? [
          range.endContainer,
          range.endOffset,
          range.startContainer,
          range.startOffset,
        ]
      : [
          range.startContainer,
          range.startOffset,
          range.endContainer,
          range.endOffset,
        ]

  return {
    anchorNode,
    anchorOffset,
    focusNode,
    focusOffset,
    isCollapsed: range.collapsed,
  }
}
