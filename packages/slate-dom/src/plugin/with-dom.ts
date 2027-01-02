import {
  BaseEditor,
  Descendant,
  Editor,
  Element,
  Location,
  Node,
  Operation,
  Path,
  PathRef,
  Range,
  Transforms,
} from 'slate'
import {
  TextDiff,
  transformPendingPoint,
  transformPendingRange,
  transformTextDiff,
} from '../utils/diff-text'
import {
  DOMElement,
  DOMNode,
  getPlainText,
  getSlateFragmentAttribute,
  getSlateFragmentFormat,
  isDOMElement,
  isDOMText,
} from '../utils/dom'
import { Key } from '../utils/key'
import { findCurrentLineRange, findHardLineEnd } from '../utils/lines'
import {
  IS_NODE_MAP_DIRTY,
  EDITOR_TO_KEY_TO_ELEMENT,
  EDITOR_TO_ON_CHANGE,
  EDITOR_TO_PENDING_ACTION,
  EDITOR_TO_PENDING_DIFFS,
  EDITOR_TO_PENDING_INSERTION_MARKS,
  EDITOR_TO_PENDING_SELECTION,
  EDITOR_TO_SCHEDULE_FLUSH,
  EDITOR_TO_USER_MARKS,
  EDITOR_TO_USER_SELECTION,
  NODE_TO_KEY,
} from '../utils/weak-maps'
import { copyNodeInUse } from '../utils/node-identity'
import { DOMEditor } from './dom-editor'

const TABLE_PARTS = ['TABLE', 'THEAD', 'TBODY', 'TFOOT', 'TR']

/**
 * `withDOM` adds DOM specific behaviors to the editor.
 *
 * If you are using TypeScript, you must extend Slate's CustomTypes to use
 * this plugin.
 *
 * See https://docs.slatejs.org/concepts/11-typescript to learn how.
 */

const wrapInClipboardAncestors = (
  contents: DocumentFragment,
  start: DOMNode,
  editorElement: DOMElement,
  includeInlines: boolean
): DocumentFragment => {
  const includeLists = contents.querySelector('li') !== null
  let includeTable = TABLE_PARTS.includes(start.nodeName)
  let wrapped = contents

  for (
    let ancestor = isDOMElement(start) ? start : start.parentElement;
    ancestor && ancestor !== editorElement;
    ancestor = ancestor.parentElement
  ) {
    if (
      (includeLists && ['OL', 'UL', 'LI'].includes(ancestor.nodeName)) ||
      (includeTable && TABLE_PARTS.includes(ancestor.nodeName)) ||
      (includeInlines &&
        ancestor.getAttribute('data-slate-inline') === 'true' &&
        !ancestor.hasAttribute('data-slate-void'))
    ) {
      const shell = ancestor.cloneNode(false)
      shell.appendChild(wrapped)
      wrapped = ancestor.ownerDocument.createDocumentFragment()
      wrapped.appendChild(shell)

      if (ancestor.nodeName === 'TABLE') {
        includeTable = false
      }
    }
  }

  return wrapped
}

// COMPAT: In Chrome and Safari, if we don't add the `white-space` style
// then leading and trailing spaces will be ignored. (2017/09/21)
const keepWhiteSpace = (element: HTMLElement) => {
  if (element.closest('pre')) return

  const [text, ...lines] = (element.textContent ?? '').split('\n')
  element.style.whiteSpace = 'pre-wrap'
  element.textContent = text
  lines.forEach(line => {
    element.append(element.ownerDocument.createElement('br'), line)
  })
}

export const withDOM = <T extends BaseEditor>(
  editor: T,
  clipboardFormatKey = 'x-slate-fragment'
): T & DOMEditor => {
  const e = editor as T & DOMEditor
  const {
    apply,
    onChange,
    deleteBackward,
    deleteForward,
    addMark,
    removeMark,
    insertNodes,
  } = e

  e.insertNodes = (nodes, options) => {
    insertNodes(
      Node.isNode(nodes) ? copyNodeInUse(nodes) : nodes.map(copyNodeInUse),
      options
    )
  }

  // The WeakMap which maps a key to a specific HTMLElement must be scoped to the editor instance to
  // avoid collisions between editors in the DOM that share the same value.
  EDITOR_TO_KEY_TO_ELEMENT.set(e, new WeakMap())

  e.addMark = (key, value) => {
    EDITOR_TO_SCHEDULE_FLUSH.get(e)?.()

    if (
      !EDITOR_TO_PENDING_INSERTION_MARKS.get(e) &&
      EDITOR_TO_PENDING_DIFFS.get(e)?.length
    ) {
      // Ensure the current pending diffs originating from changes before the addMark
      // are applied with the current formatting
      EDITOR_TO_PENDING_INSERTION_MARKS.set(e, null)
    }

    EDITOR_TO_USER_MARKS.delete(e)

    addMark(key, value)
  }

  e.removeMark = key => {
    if (
      !EDITOR_TO_PENDING_INSERTION_MARKS.get(e) &&
      EDITOR_TO_PENDING_DIFFS.get(e)?.length
    ) {
      // Ensure the current pending diffs originating from changes before the addMark
      // are applied with the current formatting
      EDITOR_TO_PENDING_INSERTION_MARKS.set(e, null)
    }

    EDITOR_TO_USER_MARKS.delete(e)

    removeMark(key)
  }

  e.deleteBackward = unit => {
    if (unit !== 'line') {
      return deleteBackward(unit)
    }

    if (e.selection && Range.isCollapsed(e.selection)) {
      const parentBlockEntry = Editor.above(e, {
        match: n => Node.isElement(n) && Editor.isBlock(e, n),
        at: e.selection,
      })

      if (parentBlockEntry) {
        const [, parentBlockPath] = parentBlockEntry
        const parentElementRange = Editor.range(
          e,
          parentBlockPath,
          e.selection.anchor
        )

        const currentLineRange = findCurrentLineRange(e, parentElementRange)

        if (!Range.isCollapsed(currentLineRange)) {
          Transforms.delete(e, { at: currentLineRange })
        } else {
          deleteBackward('character')
        }
      }
    }
  }

  e.deleteForward = unit => {
    const lineEnd =
      unit === 'line' && e.selection && Range.isCollapsed(e.selection)
        ? findHardLineEnd(e, e.selection.anchor)
        : undefined

    if (lineEnd) {
      Transforms.delete(e, {
        at: Editor.range(e, e.selection!, lineEnd),
        hanging: true,
      })
    } else {
      deleteForward(unit)
    }
  }

  // This attempts to reset the NODE_TO_KEY entry to the correct value
  // as apply() changes the object reference and hence invalidates the NODE_TO_KEY entry
  e.apply = (op: Operation) => {
    const matches: [Path, Key][] = []
    const pathRefMatches: [PathRef, Key][] = []

    const pendingDiffs = EDITOR_TO_PENDING_DIFFS.get(e)
    if (pendingDiffs?.length) {
      const transformed = pendingDiffs
        .map(textDiff => transformTextDiff(textDiff, op))
        .filter(Boolean) as TextDiff[]

      EDITOR_TO_PENDING_DIFFS.set(e, transformed)
    }

    const pendingSelection = EDITOR_TO_PENDING_SELECTION.get(e)
    if (pendingSelection) {
      EDITOR_TO_PENDING_SELECTION.set(
        e,
        transformPendingRange(e, pendingSelection, op)
      )
    }

    const pendingAction = EDITOR_TO_PENDING_ACTION.get(e)
    if (pendingAction?.at) {
      const at = Location.isPoint(pendingAction?.at)
        ? transformPendingPoint(e, pendingAction.at, op)
        : transformPendingRange(e, pendingAction.at, op)

      EDITOR_TO_PENDING_ACTION.set(e, at ? { ...pendingAction, at } : null)
    }

    switch (op.type) {
      case 'insert_text':
      case 'remove_text':
      case 'set_node':
      case 'split_node': {
        matches.push(...getMatches(e, op.path))
        break
      }

      case 'set_selection': {
        // Selection was manually set, don't restore the user selection after the change.
        EDITOR_TO_USER_SELECTION.get(e)?.unref()
        EDITOR_TO_USER_SELECTION.delete(e)
        break
      }

      case 'insert_node':
      case 'remove_node': {
        matches.push(...getMatches(e, Path.parent(op.path)))
        break
      }

      case 'merge_node': {
        const prevPath = Path.previous(op.path)
        matches.push(...getMatches(e, prevPath))
        break
      }

      case 'move_node': {
        const commonPath = Path.common(
          Path.parent(op.path),
          Path.parent(op.newPath)
        )
        matches.push(...getMatches(e, commonPath))

        let changedPath: Path
        if (Path.isBefore(op.path, op.newPath)) {
          matches.push(...getMatches(e, Path.parent(op.path)))
          changedPath = op.newPath
        } else {
          matches.push(...getMatches(e, Path.parent(op.newPath)))
          changedPath = op.path
        }

        const changedNode = Node.get(editor, Path.parent(changedPath))
        const changedNodeKey = DOMEditor.findKey(e, changedNode)
        const changedPathRef = Editor.pathRef(e, Path.parent(changedPath))
        pathRefMatches.push([changedPathRef, changedNodeKey])

        break
      }
    }

    apply(op)

    switch (op.type) {
      case 'insert_node':
      case 'remove_node':
      case 'merge_node':
      case 'move_node':
      case 'split_node':
      case 'insert_text':
      case 'remove_text':
      case 'set_selection': {
        // FIXME: Rename to something like IS_DOM_EDITOR_DESYNCED
        // to better reflect reality, see #5792
        IS_NODE_MAP_DIRTY.set(e, true)
      }
    }

    for (const [path, key] of matches) {
      const [node] = Editor.node(e, path)
      NODE_TO_KEY.set(node, key)
    }

    for (const [pathRef, key] of pathRefMatches) {
      if (pathRef.current) {
        const [node] = Editor.node(e, pathRef.current)
        NODE_TO_KEY.set(node, key)
      }

      pathRef.unref()
    }
  }

  e.onDOMError = (error: unknown) => {
    if (typeof globalThis.reportError === 'function') {
      globalThis.reportError(error)
    } else {
      setTimeout(() => {
        throw error
      })
    }
  }

  e.setFragmentData = (data: Pick<DataTransfer, 'getData' | 'setData'>) => {
    const { selection } = e

    if (!selection) {
      return
    }

    const [start, end] = Range.edges(selection)
    const startVoid = Editor.void(e, { at: start.path })
    const endVoid = Editor.void(e, { at: end.path })

    if (Range.isCollapsed(selection) && !startVoid) {
      return
    }

    // Create a fake selection so that we can add a Base64-encoded copy of the
    // fragment to the HTML, to decode on future pastes.
    const domRange = DOMEditor.toDOMRange(e, selection)

    // COMPAT: If the end node is a void node, we need to move the end of the
    // range from the void node's spacer span, to the end of the void node's
    // content, since the spacer is before void's content in the DOM.
    if (endVoid) {
      const [voidNode] = endVoid
      domRange.setEndAfter(DOMEditor.toDOMNode(e, voidNode))
    }

    let contents = domRange.cloneContents()
    const commonAncestor = domRange.commonAncestorContainer
    let attach = contents.childNodes[0] as HTMLElement
    contents.childNodes.forEach(node => {
      if (node.textContent && node.textContent.trim() !== '') {
        attach = node as HTMLElement
      }
    })

    // COMPAT: If the start node is a void node, we need to attach the encoded
    // fragment to the void node's content node instead of the spacer, because
    // attaching it to empty `<div>/<span>` nodes will end up having it erased by
    // most browsers. (2018/04/27)
    if (startVoid) {
      attach = contents.querySelector('[data-slate-spacer]')! as HTMLElement
    }

    // Remove any zero-width space spans from the cloned DOM so that they don't
    // show up elsewhere when pasted.
    Array.from(contents.querySelectorAll('[data-slate-zero-width]')).forEach(
      zw => {
        const isNewline = zw.getAttribute('data-slate-zero-width') === 'n'
        zw.textContent = ''
        if (isNewline) {
          zw.appendChild(zw.ownerDocument.createElement('br'))
        }
      }
    )

    // Set a `data-slate-fragment` attribute on a non-empty node, so it shows up
    // in the HTML, and can be used for intra-Slate pasting. If it's a text
    // node, wrap it in a `<span>` so we have something to set an attribute on.
    if (isDOMText(attach)) {
      const span = attach.ownerDocument.createElement('span')
      span.appendChild(attach)
      contents.appendChild(span)
      attach = span
      keepWhiteSpace(span)
    }

    contents
      .querySelectorAll<HTMLElement>('[data-slate-string]')
      .forEach(keepWhiteSpace)

    const fragment = e.getFragment()
    const string = JSON.stringify(fragment)
    const encoded = window.btoa(encodeURIComponent(string))
    const { attribute, prefix } = getSlateFragmentFormat(clipboardFormatKey)
    attach.setAttribute(attribute, prefix + encoded)
    data.setData(`application/${clipboardFormatKey}`, encoded)

    contents = wrapInClipboardAncestors(
      contents,
      commonAncestor,
      DOMEditor.toDOMNode(e, e),
      !startVoid && !endVoid
    )

    // Add the content to a <div> so that we can get its inner HTML.
    const div = contents.ownerDocument.createElement('div')
    div.appendChild(contents)
    div.setAttribute('hidden', 'true')
    contents.ownerDocument.body.appendChild(div)
    data.setData('text/html', div.innerHTML)
    data.setData('text/plain', getPlainText(div))
    contents.ownerDocument.body.removeChild(div)
    return data
  }

  e.insertData = (data: DataTransfer) => {
    if (!e.insertFragmentData(data)) {
      e.insertTextData(data)
    }
  }

  e.insertFragmentData = (data: DataTransfer): boolean => {
    /**
     * Checking copied fragment from application/x-slate-fragment or data-slate-fragment
     */
    const fragment =
      data.getData(`application/${clipboardFormatKey}`) ||
      getSlateFragmentAttribute(data, clipboardFormatKey)

    if (fragment) {
      const decoded = decodeURIComponent(window.atob(fragment))
      const parsed = JSON.parse(decoded) as Node[]
      e.insertFragment(parsed)
      return true
    }
    return false
  }

  e.insertTextData = (data: DataTransfer): boolean => {
    const text = data.getData('text/plain')

    if (!text) {
      return false
    }

    const lines = text.split(/\r\n|\r|\n/)

    if (lines.length === 1) {
      e.insertText(text)
      return true
    }

    if (isInsideIsolatedBlock(e)) {
      e.insertText(lines.join('\n'))
      return true
    }

    if (isInsideInline(e)) {
      insertLinesInsideInline(e, lines)
      return true
    }

    const fragment = getPlainTextFragment(e, lines)

    if (fragment) {
      e.insertFragment(fragment)
    }

    return true
  }

  e.onChange = options => {
    const onContextChange = EDITOR_TO_ON_CHANGE.get(e)

    if (onContextChange) {
      onContextChange(options)
    }

    onChange(options)
  }

  return e
}

const getMatches = (e: Editor, path: Path) => {
  const matches: [Path, Key][] = []
  for (const [n, p] of Editor.levels(e, { at: path })) {
    const key = DOMEditor.findKey(e, n)
    matches.push([p, key])
  }
  return matches
}

const isInsideInline = (editor: Editor) =>
  !!editor.selection &&
  !!Editor.above(editor, {
    at: Range.start(editor.selection),
    match: node => Element.isElement(node) && Editor.isInline(editor, node),
  })

const isInsideIsolatedBlock = (editor: Editor) => {
  const entry =
    editor.selection &&
    Editor.above(editor, {
      at: Range.start(editor.selection),
      match: node => Element.isElement(node) && Editor.isBlock(editor, node),
    })

  return !!entry && !!editor.isIsolated?.(entry[0] as Element)
}

const insertLinesInsideInline = (editor: Editor, lines: string[]) => {
  const marks = Editor.marks(editor) ?? {}
  const middle = lines.slice(1, -1)

  editor.insertText(lines[0])
  Transforms.splitNodes(editor, { always: true })

  if (middle.length && editor.selection) {
    const { anchor } = editor.selection
    const [[{ children, ...blockProps }, blockPath]] = Editor.nodes(editor, {
      at: anchor,
      match: node => Element.isElement(node) && Editor.isBlock(editor, node),
      mode: 'lowest',
    })
    const inlines = Array.from(
      Editor.nodes(editor, {
        at: anchor,
        match: node => Element.isElement(node) && Editor.isInline(editor, node),
      }),
      ([{ children, ...inlineProps }]) => inlineProps
    )
    const wrap = (line: string) =>
      inlines.reduceRight<Descendant>(
        (child, inlineProps) =>
          ({ ...inlineProps, children: [child] }) as Element,
        { ...marks, text: line }
      )

    Transforms.insertNodes(
      editor,
      middle.map(
        line => ({ ...blockProps, children: [wrap(line)] }) as Element
      ),
      { at: blockPath, select: false }
    )
  }

  editor.insertText(lines[lines.length - 1])
}

const getPlainTextFragment = (editor: Editor, lines: string[]) => {
  if (!editor.selection) {
    return null
  }

  const entry = Editor.above(editor, {
    at: Range.start(editor.selection),
    match: node => Element.isElement(node) && Editor.isBlock(editor, node),
    mode: 'lowest',
  })

  if (!entry) {
    return null
  }

  const [block] = entry
  const { children, ...blockProps } = block
  const marks = Editor.marks(editor) ?? {}

  return lines.map(line => ({
    ...(Editor.isVoid(editor, block) ? {} : blockProps),
    children: [{ ...marks, text: line }],
  })) as Element[]
}
