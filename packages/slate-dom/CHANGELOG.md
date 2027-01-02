# slate-dom

## 0.148.8

### Patch Changes

- [#6523](https://github.com/ianstormtaylor/slate/pull/6523) [`d52aa41`](https://github.com/ianstormtaylor/slate/commit/d52aa4145e4f1af6be2924540070192ec7fefaf0) Thanks [@qiushi-dev](https://github.com/qiushi-dev)! - Deleting a line backward (Cmd+Backspace on a Mac) keeps the line break before it. In a block with soft breaks, it also deleted that line break, so what was left of the line joined the line above.

- [#6475](https://github.com/ianstormtaylor/slate/pull/6475) [`911f352`](https://github.com/ianstormtaylor/slate/commit/911f352ed88d1f4a8fe585575d3cc70223f4954b) Thanks [@victor-studios](https://github.com/victor-studios)! - Paste several lines of plain text as plain blocks when the selection starts in a block void. They were pasted as copies of the void before, which hid the text.

## 0.148.7

### Patch Changes

- [#6506](https://github.com/ianstormtaylor/slate/pull/6506) [`2c975e5`](https://github.com/ianstormtaylor/slate/commit/2c975e5eb0995a51578ec9a9187f13bef1ce6c0c) Thanks [@skybleak333](https://github.com/skybleak333)! - Keep soft line breaks and repeated spaces in copied HTML. Pasting two blocks into another app used to join the lines of each block, and a part of one text was pasted as a line that does not wrap.

- [#6510](https://github.com/ianstormtaylor/slate/pull/6510) [`2b6a0bf`](https://github.com/ianstormtaylor/slate/commit/2b6a0bff7dc4190af2cd3deefc9ce806d6e322b4) Thanks [@Mort1d](https://github.com/Mort1d)! - Keep pasted content inside an isolated block that holds text, such as a table cell. Pasting blocks into it with `insertFragment` replaced an empty cell or split a filled one, and pasting several lines of plain text added a cell for each line. The pasted blocks are now joined with line breaks.

## 0.148.5

### Patch Changes

- [#6489](https://github.com/ianstormtaylor/slate/pull/6489) [`8a7e754`](https://github.com/ianstormtaylor/slate/commit/8a7e754081abecbf68b388ce7dfa22be4bf3f2de) Thanks [@ynaamane](https://github.com/ynaamane)! - Keep the table around copied HTML when the selection spans rows or cells, so it still parses as a table.

- [#6491](https://github.com/ianstormtaylor/slate/pull/6491) [`6986272`](https://github.com/ianstormtaylor/slate/commit/69862728f8b814078143e6edb07965f8afacfd9b) Thanks [@GharsallahDev](https://github.com/GharsallahDev)! - Copy each table row as its own line in plain text, with tabs between the cells, instead of joining all cells together.

- [#6481](https://github.com/ianstormtaylor/slate/pull/6481) [`0f2e4b0`](https://github.com/ianstormtaylor/slate/commit/0f2e4b08cabfe1f99cdae62d5ffcf172d520b417) Thanks [@loocnguyn](https://github.com/loocnguyn)! - Copy a node object that is used more than once inside one inserted node or initial value, such as a table row built from one empty cell. The repeated nodes shared a React key and a path, so React warned about duplicate keys and a click in one cell could put the caret in another.

## 0.148.3

### Patch Changes

- [#6455](https://github.com/ianstormtaylor/slate/pull/6455) [`acb2bbf`](https://github.com/ianstormtaylor/slate/commit/acb2bbf93bb6b7278dfead4d1e0da6e6ad2dfd1d) Thanks [@baggelisp](https://github.com/baggelisp)! - Copy each list item as its own line in plain text, instead of joining the items into one line.

## 0.148.2

### Patch Changes

- [#6413](https://github.com/ianstormtaylor/slate/pull/6413) [`134f980`](https://github.com/ianstormtaylor/slate/commit/134f9801e44bfeece9fafac978897650a8075081) Thanks [@HaibaraAiAPTX](https://github.com/HaibaraAiAPTX)! - Resolve `DOMEditor.findEventRange` targets via `event.composedPath()`.

- [#6412](https://github.com/ianstormtaylor/slate/pull/6412) [`568b20a`](https://github.com/ianstormtaylor/slate/commit/568b20a0f236c39b74fe87d8ae52cb43a050c20e) Thanks [@HaibaraAiAPTX](https://github.com/HaibaraAiAPTX)! - Resolve selections, focus restoration, and composing word ranges inside nested Shadow DOM roots using `getComposedRanges` and ShadowRoot-aware lookups, and update `Editable` selection sync in `slate-react` (using the new `slate-dom` helpers) so WebKit/Safari preserves backward selection direction in Shadow DOM.

## 0.148.0

### Minor Changes

- [#6435](https://github.com/ianstormtaylor/slate/pull/6435) [`07de6e0`](https://github.com/ianstormtaylor/slate/commit/07de6e06d89e84d43203b306704c2dcc0d60f072) Thanks [@advance-hub](https://github.com/advance-hub)! - Respect `clipboardFormatKey` when recovering Slate fragments from HTML. Custom formats fall back to plain text when the HTML has no matching key and the custom MIME type is unavailable.

### Patch Changes

- [#6431](https://github.com/ianstormtaylor/slate/pull/6431) [`2332126`](https://github.com/ianstormtaylor/slate/commit/2332126b3e04933bca7e9e947ac4e8c4b5afca9e) Thanks [@advance-hub](https://github.com/advance-hub)! - Keep the Slate fragment in copied HTML when a selection ends in a void, so pasting from HTML preserves trailing images and mentions.

## 0.147.10

### Patch Changes

- [#6400](https://github.com/ianstormtaylor/slate/pull/6400) [`4bac313`](https://github.com/ianstormtaylor/slate/commit/4bac313d6339b45ffc1e31d0cfa2a5645e7ddf48) Thanks [@farisbasha](https://github.com/farisbasha)! - A pending Android text diff now stays a valid range when a `remove_text` operation overlaps its start or end, or removes the text around a pending insertion, instead of ending before its start.

## 0.147.3

### Patch Changes

- [#6346](https://github.com/ianstormtaylor/slate/pull/6346) [`b34e312`](https://github.com/ianstormtaylor/slate/commit/b34e312328fc17442b5f01d925b28adf6e725106) Thanks [@dylans](https://github.com/dylans)! - On Android, `toSlatePoint` no longer throws `TypeError` reading `hasAttribute` of null when the DOM point is in a text node the keyboard has detached. It returns null with `suppressThrow`, and otherwise throws the usual "Cannot resolve a Slate point" error. Seen with Firefox for Android while accepting a keyboard suggestion in a new paragraph (#6343).

## 0.147.0

### Minor Changes

- [#6338](https://github.com/ianstormtaylor/slate/pull/6338) [`6c4cab5`](https://github.com/ianstormtaylor/slate/commit/6c4cab53efa2645ba797d12fcbce002e33477b0b) Thanks [@dylans](https://github.com/dylans)! - Add `resolveDOMNode`, `resolveSlateNode`, `resolveSlatePoint` and `resolveSlateRange`, which return `null` instead of throwing, like `resolveDOMPoint` and `resolveDOMRange`. Unlike `suppressThrow: true`, `resolveSlatePoint` and `resolveSlateRange` also return `null` before `Editable` mounts and for a selection with no range. The `to` lookups and `suppressThrow` are unchanged.

## 0.146.1

### Patch Changes

- [#6334](https://github.com/ianstormtaylor/slate/pull/6334) [`0f99057`](https://github.com/ianstormtaylor/slate/commit/0f9905778ffb983c10ede0a4d0efecb61c4c0032) Thanks [@dylans](https://github.com/dylans)! - `resolveDOMPoint` and `resolveDOMRange` no longer report a miss through `editor.onDOMError`. A miss is often ordinary: a layout effect that measures the selection runs before the edited text's DOM is attached, and replacing `editor.children` can leave the selection past the end of the new text, so these were reported as broken rendering when nothing was wrong. Slate no longer calls `editor.onDOMError` itself; the hook stays for apps and plugins.

  `resolveDOMRange` also returns `null` instead of throwing when the editor's window isn't registered yet, for example from a layout effect inside the first render, and checks the focus only when the anchor resolves. Scrolling the selection into view no longer throws when the unhung range ends in an element that doesn't render its children.

## 0.146.0

### Patch Changes

- [#6332](https://github.com/ianstormtaylor/slate/pull/6332) [`4e73172`](https://github.com/ianstormtaylor/slate/commit/4e7317263b4e70fabbc408bd687537e092729a4d) Thanks [@dylans](https://github.com/dylans)! - Add `Node.findPath(root, node)`, which finds a node's path by walking the tree and returns `undefined` if the node isn't there. It doesn't depend on rendering, so it works without slate-react, for example on a server. `DOMEditor.findPath` uses it as its fallback when the rendered node maps are stale.

## 0.142.0

### Minor Changes

- [#6266](https://github.com/ianstormtaylor/slate/pull/6266) [`bc91dca`](https://github.com/ianstormtaylor/slate/commit/bc91dca60f376c34c7397a86cb7eb1030bbc6573) Thanks [@dylans](https://github.com/dylans)! - Add `editor.onDOMError` and the lookups `DOMEditor.resolveDOMPoint`, `DOMEditor.resolveDOMRange` and `DOMEditor.resolveEventRange`.

  The resolve lookups return `null` instead of throwing. While the DOM is still catching up with the model (the editor isn't mounted, a render is pending, or Android input hasn't been applied yet), a missing point is ordinary and isn't reported. Once the DOM has settled, a point that still can't be found means a broken rendering contract, such as an element that doesn't render its `children`, and is reported through `editor.onDOMError`, which passes it to the browser's `reportError` by default.

  Slate's own handlers now use these lookups with no try/catch. ArrowUp near a trailing newline, the `beforeinput` link-end check, shift-clicking past a selected void and restoring the DOM selection no longer throw out of their handlers. Selection syncing, which used to swallow every failure, now reports only the broken-contract case.

  slate-react now requires slate-dom 0.141.0 or later.

- [#6265](https://github.com/ianstormtaylor/slate/pull/6265) [`82f6713`](https://github.com/ianstormtaylor/slate/commit/82f671373cecabef3592e519623b0e990b34ff75) Thanks [@dylans](https://github.com/dylans)! - Multi-line plain-text paste now builds the lines into a fragment and calls `editor.insertFragment` once, instead of splitting the block and calling `editor.insertText` for each line. Pasting 22,000 lines runs about eight times faster.

  Changes plugins can see:

  - Outside inlines, `insertFragment` overrides now receive multi-line plain-text pastes, and `insertText` overrides no longer see them. Single-line pastes still go through `insertText`.
  - The operations are an `insert_node` per middle line instead of a `split_node` per line. Code that matches operation types in `apply` sees the new shape.
  - Every pasted line gets the block properties and marks at the caret, including pending `editor.marks`.
  - With the caret inside an inline such as a link, every line still stays inside it, as before. The first and last lines go through `insertText`, and the middle lines are inserted with one `insertNodes` call instead of one split per line.

### Patch Changes

- [#6317](https://github.com/ianstormtaylor/slate/pull/6317) [`69658fa`](https://github.com/ianstormtaylor/slate/commit/69658fa1fd51170c8af041e871948f4146558d00) Thanks [@dylans](https://github.com/dylans)! - Fix `HAS_BEFORE_INPUT_SUPPORT` so legacy Chrome (75 and older) uses the `beforeinput` fallback as intended. The check combined the desktop and Android legacy flags with `||`, which was true for almost every browser.

## 0.140.0

### Minor Changes

- [#6105](https://github.com/ianstormtaylor/slate/pull/6105) [`a07df52`](https://github.com/ianstormtaylor/slate/commit/a07df527916fe6439c1c39a9512889a9b33c00dc) Thanks [@janpaepke](https://github.com/janpaepke)! - Stop drops from throwing when the browser resolves the drop position outside of the editor. `<Editable>` resolved the target range from the drop coordinates via `caretRangeFromPoint`, which can land on a DOM node outside of the editor even though the event's target is inside it (e.g. when the page scrolled between the last `dragover` and the `drop`); the resulting "Cannot resolve a Slate point from DOM point" error escaped the event handler and the drop was lost. The dropped data now goes to the current selection instead (the end of the document without one), and internally dragged content stays where it is. `DOMEditor.findEventRange` gained a `suppressThrow` option for this and returns `null` when the range cannot be resolved.

## 0.136.0

### Minor Changes

- [#6268](https://github.com/ianstormtaylor/slate/pull/6268) [`1e9e7e1`](https://github.com/ianstormtaylor/slate/commit/1e9e7e1bc1b970af5201c28319145e628981795c) Thanks [@dylans](https://github.com/dylans)! - Add `Editor.word`, which returns the range of the word around a point within its block. Words can cross mark changes and inline links but stop at voids, and `isWordCharacter` lets you define your own word characters. `ReactEditor.getWord` also includes text an input method is still composing.

  The `'word'` unit (word deletion, word movement, and `Editor.before`/`after`/`positions`) now uses `Intl.Segmenter`, where available, to split runs of word characters. Chinese, Japanese and Thai text without spaces now deletes and moves one word at a time instead of a whole phrase. Text with spaces between words is unaffected.

## 0.134.0

### Patch Changes

- [#6250](https://github.com/ianstormtaylor/slate/pull/6250) [`b70a400`](https://github.com/ianstormtaylor/slate/commit/b70a4001b25e603ebfde866c3ae86d9786d40ce2) Thanks [@dylans](https://github.com/dylans)! - Fix typing on Android right after toggling a mark with a collapsed selection. The first letter no longer moves the caret past the end of the previous leaf, which closed the soft keyboard and scattered the following letters, and a composition into the new marked text is no longer interrupted by a re-render.

- [#6256](https://github.com/ianstormtaylor/slate/pull/6256) [`f5b29a0`](https://github.com/ianstormtaylor/slate/commit/f5b29a0e28850a9b6160df28b8fdc38e6401d06d) Thanks [@dylans](https://github.com/dylans)! - Add Editor.hasRange to core and have DOMEditor.hasRange and ReactEditor.hasRange use it, falling back to the path check with older slate versions.

- [#6241](https://github.com/ianstormtaylor/slate/pull/6241) [`ea6e643`](https://github.com/ianstormtaylor/slate/commit/ea6e643d68146a6a6908ca450d1ed8d3332d8d46) Thanks [@dylans](https://github.com/dylans)! - Keep list containers and list items around copied HTML when the selection spans list items, including nested lists and inline void boundaries. Copies within one item retain their existing HTML and plain text.

## 0.133.6

### Patch Changes

- [#6228](https://github.com/ianstormtaylor/slate/pull/6228) [`3a5e736`](https://github.com/ianstormtaylor/slate/commit/3a5e736e3818f46bed66afa342690120797b5e67) Thanks [@dylans](https://github.com/dylans)! - Return the correct path from `findPath` when it is called after an operation but before the editor re-renders, such as in `onChange`, instead of throwing or returning the old path.

- [#6226](https://github.com/ianstormtaylor/slate/pull/6226) [`a8329a2`](https://github.com/ianstormtaylor/slate/commit/a8329a27140fe468c306933a8ed1bebd610d88b9) Thanks [@dylans](https://github.com/dylans)! - Copy `initialValue` nodes that another editor is already using, so two `Slate` components given the same value render and edit independently instead of throwing "Unable to find the path for Slate node". Requires slate-dom 0.133.6 or newer.

## 0.133.5

### Patch Changes

- [#6220](https://github.com/ianstormtaylor/slate/pull/6220) [`3eed905`](https://github.com/ianstormtaylor/slate/commit/3eed9053d1058cfab8744a965be6156fec259cac) Thanks [@dylans](https://github.com/dylans)! - Keep input, selection and history events from native contenteditable regions nested inside non-editable containers out of the surrounding Slate editor. Preserve Slate text and event hosts inside custom editable islands.

- [#6223](https://github.com/ianstormtaylor/slate/pull/6223) [`8c929a8`](https://github.com/ianstormtaylor/slate/commit/8c929a8fd83bb9f96e758a22a3f005351adc089b) Thanks [@dylans](https://github.com/dylans)! - Keep the Firefox caret on the new line after a trailing soft break without adding zero-width characters to the document. Preserve selection offsets and copied text around the extra rendering newline.

  Requires slate-dom 0.133.5 or newer for the matching DOM selection mapping.

## 0.133.1

### Patch Changes

- [#6203](https://github.com/ianstormtaylor/slate/pull/6203) [`e78057b`](https://github.com/ianstormtaylor/slate/commit/e78057b0cac86bd84a8a035bd48cc63415b8e906) Thanks [@dylans](https://github.com/dylans)! - Fall back to deleting backward by character when deleting to the start of a line has an empty range, allowing empty blocks and block starts to merge with preceding content.

## 0.132.0

### Patch Changes

- [#6191](https://github.com/ianstormtaylor/slate/pull/6191) [`edda8d0`](https://github.com/ianstormtaylor/slate/commit/edda8d08a38f0f6c56f45ff87c08506135745103) Thanks [@dylans](https://github.com/dylans)! - Copying text that contains inline voids, such as mentions, no longer puts each void on its own line in plain text.

## 0.131.0

### Patch Changes

- [#6186](https://github.com/ianstormtaylor/slate/pull/6186) [`843bfaa`](https://github.com/ianstormtaylor/slate/commit/843bfaa3bcbe2051264b63ac846d5c5375b15e02) Thanks [@dylans](https://github.com/dylans)! - Copying text inside an inline element, such as a link, now keeps that element in the copied HTML, so pasting into other apps (or HTML-based paste handlers) keeps the link.

- [#6185](https://github.com/ianstormtaylor/slate/pull/6185) [`8cd5101`](https://github.com/ianstormtaylor/slate/commit/8cd5101da644eb99f7cf87e9a2f1acde23edc025) Thanks [@dylans](https://github.com/dylans)! - Copying an empty line now gives one blank line in plain text instead of two.

## 0.130.1

### Patch Changes

- [#6169](https://github.com/ianstormtaylor/slate/pull/6169) [`fa2fcd0`](https://github.com/ianstormtaylor/slate/commit/fa2fcd0c2fb120fa48d08fdef31ad66fce3fbdfa) Thanks [@dylans](https://github.com/dylans)! - Keep empty blocks as a `<br>` in copied HTML, so pasting into Word and other rich-text targets no longer drops empty lines.

## 0.130.0

### Patch Changes

- [#6159](https://github.com/ianstormtaylor/slate/pull/6159) [`6b7a233`](https://github.com/ianstormtaylor/slate/commit/6b7a233a26c36b7991ce5d4992a7e2479e5ec2b4) Thanks [@dylans](https://github.com/dylans)! - Copy node objects passed to `insertNodes` that are already in a document, or that were inserted before, so each position gets its own object. Reusing an object, such as a template node inserted twice, made two nodes share one key and one parent entry, which broke rendering, selection and `findPath`. A node's first insertion keeps its object identity.

## 0.129.0

### Minor Changes

- [#6009](https://github.com/ianstormtaylor/slate/pull/6009) [`e885f88`](https://github.com/ianstormtaylor/slate/commit/e885f884d503e74ac2c12330040cbbf87b3216d9) Thanks [@gbalint](https://github.com/gbalint)! - Add `DOMEditor.isMounted(editor)` to check whether the editor has a DOM element, and use it in `focus` and `hasDOMNode`. `hasDOMNode` now returns `false` for an editor that is not mounted, instead of throwing.

### Patch Changes

- [#6139](https://github.com/ianstormtaylor/slate/pull/6139) [`b15d7dc`](https://github.com/ianstormtaylor/slate/commit/b15d7dcee3cc6a24fb1c4c27e2a54f8caaeb1fc5) Thanks [@dylans](https://github.com/dylans)! - Keep the editor's selection when `DOMEditor.focus` is called with a void, such as a mention, selected. The DOM selection is now applied after focusing the editable, because Chromium resets a caret placed inside non-editable content when focus arrives afterwards.

- [#6136](https://github.com/ianstormtaylor/slate/pull/6136) [`96ceedb`](https://github.com/ianstormtaylor/slate/commit/96ceedb1a004e6b542277a26403c0eda46eb343c) Thanks [@dylans](https://github.com/dylans)! - Keep a forward DOM selection that ends inside a block void when converting it with `toSlateRange`, instead of unhanging it to the end of the previous block.

- [#6131](https://github.com/ianstormtaylor/slate/pull/6131) [`6c7c452`](https://github.com/ianstormtaylor/slate/commit/6c7c4522e144b9bac00427527076e8a38e6bce6d) Thanks [@dylans](https://github.com/dylans)! - Resolve drop positions inside shadow DOM. `findEventRange` passes the editor's shadow root to `caretPositionFromPoint` where the browser supports it, instead of resolving to the shadow host and throwing "Cannot resolve a Slate point from DOM point".

- [#6138](https://github.com/ianstormtaylor/slate/pull/6138) [`eb25ecd`](https://github.com/ianstormtaylor/slate/commit/eb25ecd984b9351477137b80b7f3e5ae93120035) Thanks [@dylans](https://github.com/dylans)! - Only read `data-slate-fragment` from an HTML attribute when pasting, so pasted text that happens to contain `data-slate-fragment="…"` no longer makes the paste fail.

## 0.128.1

### Patch Changes

- [#6055](https://github.com/ianstormtaylor/slate/pull/6055) [`4776b093`](https://github.com/ianstormtaylor/slate/commit/4776b093f61b1c47d2b7f42f4351d076baf0890d) Thanks [@ckale-scorpio](https://github.com/ckale-scorpio)! - Stop `deleteBackward('line')` from throwing when a line boundary cannot be measured against the DOM, such as when the editor's DOM is stale or not mounted. The line check now treats an unmeasurable range as being on a different line.

## 0.126.0

### Patch Changes

- [#6072](https://github.com/ianstormtaylor/slate/pull/6072) [`ea379934`](https://github.com/ianstormtaylor/slate/commit/ea379934d2155a3fc6ce67d8800a2e052fb8efcb) Thanks [@pangoyal-gong](https://github.com/pangoyal-gong)! - Fix `toSlatePoint` not respecting `suppressThrow` when `toSlateNode` throws. Only errors from `findPath` were guarded; errors from the preceding `toSlateNode` propagated unconditionally even with `suppressThrow: true`.

## 0.124.1

### Patch Changes

- [#6040](https://github.com/ianstormtaylor/slate/pull/6040) [`20a1a937`](https://github.com/ianstormtaylor/slate/commit/20a1a9371538dda1911d533e0f02b1655ffffa12) Thanks [@12joan](https://github.com/12joan)! - - Harden property accessors against untrusted keys
  - Fix incorrect argument types for the `compare` and `merge` options of `Transforms.setNodes`

## 0.124.0

### Patch Changes

- [#6019](https://github.com/ianstormtaylor/slate/pull/6019) [`b9794a97`](https://github.com/ianstormtaylor/slate/commit/b9794a97dd8141f0e09c7ebb37395197553be2f6) Thanks [@delijah](https://github.com/delijah)! - Fix text node lookup for toSlatePoint

## 0.123.1

### Patch Changes

- [#6004](https://github.com/ianstormtaylor/slate/pull/6004) [`e2a940a0`](https://github.com/ianstormtaylor/slate/commit/e2a940a0e1575a4f084923a16a1ab89cf965dfda) Thanks [@christianhg](https://github.com/christianhg)! - Fix `findPath` throwing "Unable to find the path for Slate node" after component unmount

  When `toSlatePoint` is called with `suppressThrow: true` (e.g., from `toSlateRange` during selection change handling), it should not throw errors. However, the internal `findPath` calls were not respecting this option, causing errors to be thrown when the component was unmounting and node references became stale.

  This fix wraps the `findPath` calls in `toSlatePoint` with try-catch blocks that respect the `suppressThrow` option, returning `null` instead of throwing when the option is enabled.

## 0.123.0

### Patch Changes

- [#6000](https://github.com/ianstormtaylor/slate/pull/6000) [`8d9bf305`](https://github.com/ianstormtaylor/slate/commit/8d9bf30595a6fad62ff15e302ab489ff46a2515a) Thanks [@nabbydude](https://github.com/nabbydude)! - Added `Location.isPath`, `Location.isPoint`, `Location.isRange`, and `Location.isSpan` functions, as efficient type discriminators.
  Use these instead of `Path.isPath`, `Point.isPoint`, `Range.isRange`, and `Span.isSpan` whenever possible.

## 0.121.0

### Patch Changes

- [#5982](https://github.com/ianstormtaylor/slate/pull/5982) [`dd4a77b3`](https://github.com/ianstormtaylor/slate/commit/dd4a77b3c5bb5d2d3cd6a62f49d6f318d30d6727) Thanks [@nabbydude](https://github.com/nabbydude)! - Add `Node.isEditor`, `Node.isElement`, and `Node.isText` as alternative type guards for when we already know the object is a node.
  Use these new functions instead of `Editor.isEditor`, `Element.isElement`, and `Text.isText` whenever possible, the classic functions are only necessary for typechecking an entirely unknown object.
  ===

## 0.119.0

### Minor Changes

- [#5963](https://github.com/ianstormtaylor/slate/pull/5963) [`33e74a82`](https://github.com/ianstormtaylor/slate/commit/33e74a822b82c4b9ce1444f456c5343970441ccb) Thanks [@iperzic](https://github.com/iperzic)! - Fixes an editor crash that happens when editor is placed inside Shadow DOM and the user is typing on Android

## 0.118.1

### Patch Changes

- [#5936](https://github.com/ianstormtaylor/slate/pull/5936) [`05583457`](https://github.com/ianstormtaylor/slate/commit/0558345703e3451f82ffd7eeb15dee51102b1209) Thanks [@delijah](https://github.com/delijah)! - Search backward and forward for leaf nodes in non contenteditable elements inside `toSlatePoint`

## 0.117.4

### Patch Changes

- [#5919](https://github.com/ianstormtaylor/slate/pull/5919) [`e029a87a`](https://github.com/ianstormtaylor/slate/commit/e029a87aba0d124af39c519813448201da32193d) Thanks [@12joan](https://github.com/12joan)! - Do not apply WeChat-related workarounds on recent versions of Chrome

- [#5916](https://github.com/ianstormtaylor/slate/pull/5916) [`f2ea1e1e`](https://github.com/ianstormtaylor/slate/commit/f2ea1e1e3ae281cfef145b92a9cb61c7a749363d) Thanks [@delijah](https://github.com/delijah)! - Do not retry focusing editor after it has been unmounted

## 0.116.0

### Minor Changes

- [#5871](https://github.com/ianstormtaylor/slate/pull/5871) [`fb87646e`](https://github.com/ianstormtaylor/slate/commit/fb87646e8643e1d0547134cea9d1f57912f06a92) Thanks [@12joan](https://github.com/12joan)! - - Add `splitDecorationsByChild` to split an array of decorated ranges by child index.

## 0.114.0

### Patch Changes

- [#5849](https://github.com/ianstormtaylor/slate/pull/5849) [`0fde537b`](https://github.com/ianstormtaylor/slate/commit/0fde537b52c23dd374721501e31e9aab56ce6477) Thanks [@12joan](https://github.com/12joan)! - Fix: Deleting backward by a line misses 1 character (belated changeset for https://github.com/ianstormtaylor/slate/pull/5827)

## 0.112.2

### Patch Changes

- [#5792](https://github.com/ianstormtaylor/slate/pull/5792) [`82165125`](https://github.com/ianstormtaylor/slate/commit/82165125957644f7dfe81d55a620f4d31132e3c9) Thanks [@zhi-zhi-zhi](https://github.com/zhi-zhi-zhi)! - fix: additional fix for previous fix: Prevent ReactEditor.toDOMRange crash in setDomSelection #5741

## 0.111.0

### Minor Changes

- [#5734](https://github.com/ianstormtaylor/slate/pull/5734) [`9a212512`](https://github.com/ianstormtaylor/slate/commit/9a2125127064f35332d5c06df2dfa3768f745185) Thanks [@bmingles](https://github.com/bmingles)! - Split out slate-dom package
