# Transforms API

Transforms are helper functions operating on the document. They can be used in defining your own commands.

- [Node options](transforms.md#node-options)
- [Static methods](transforms.md#static-methods)
  - [Node transforms](transforms.md#node-transforms)
  - [Selection transforms](transforms.md#selection-transforms)
  - [Text transforms](transforms.md#text-transforms)
  - [Editor transforms](transforms.md#editor-transforms)

## Node options

Transforms that target a location support a parameter `options`. This includes options specific to the transform and general `NodeOptions` to specify which Nodes in the document the transform is applied to.

```typescript
interface NodeOptions {
  at?: Location
  match?: (node: Node, path: Location) => boolean
  mode?: 'highest' | 'lowest'
  voids?: boolean
}
```

- The `at` option selects a [Location](../concepts/03-locations.md) in the editor. It defaults to the user's current selection. [Learn more about the `at` option](../concepts/04-transforms.md#the-at-option)

- The `match` option filters the set of Nodes with a custom function. [Learn more about the `match` option](../concepts/04-transforms.md#the-match-option)

- The `mode` option also filters the set of nodes.

- When `voids` is false, [void Elements](./nodes/editor.md#schema-specific-instance-methods-to-override) are filtered out.

## Static methods

### Node transforms

These transforms operate on nodes.

#### `Transforms.setChildren(editor: Editor, children: Descendant[])`

Apply an external document through Slate operations. Delegates to `editor.setChildren`, so plugins can override the transform. Unchanged child prefixes and suffixes are retained, matched by identity or by deep equality, so a refetched copy of the document with one new block emits a single `insert_node`. Compatible nodes are updated recursively; text edits replace only the changed string middle. Deep-equal cloned values emit no operations.

Nodes shared by object identity can move within or across parents with a `move_node`, preserving selections inside them. Cloned moves are treated as content edits or replacements. Normalization is held until the diff is complete, and selection and refs follow the emitted operations through their normal rules.

With `withHistory`, each external change forms one undo step and is separate from typing before and after it.

To clear an editable document, pass a schema-valid empty block, for example `[{ type: 'paragraph', children: [{ text: '' }] }]`. `setChildren` itself accepts an empty root; it does not invent a block or reset history.

#### `Transforms.insertFragment(editor: Editor, fragment: Node[], options?)`

Insert a fragment of nodes at the specified location or (if not defined) the current selection or (if not defined) the end of the document.

Options: `{at?: Location, hanging?: boolean, voids?: boolean, select?: boolean, batchDirty?: boolean, filter?: InsertFragmentFilter, shouldPreserve?: (node: Element) => boolean}`

By default, Slate unwraps blocks at the edges of the fragment when merging their content into the destination block. After filtering, `shouldPreserve` can keep a block container that would otherwise be unwrapped. Slate calls it only for non-void blocks with block children.

For example, to paste a table between the two halves of a paragraph while keeping the usual list merging behavior, use

```javascript
Transforms.insertFragment(editor, fragment, {
  shouldPreserve: node => node.type === 'table',
})
```

With `voids: true`, replacing an expanded range also deletes within void content instead of removing the void nodes as atomic units. At an inline boundary, insertion uses the surrounding text in that block, adding the empty text required by normalization if replacement temporarily removes it.

**Filtering a fragment**

`filter?: InsertFragmentFilter`

Slate calls `filter(node, { blockEntry })` before replacing the selection. `blockEntry` is the block at the start of the target range. For example, if the whole paragraph is selected, the filter still sees its text.

Returning `false` skips a node and its descendants. Slate also drops non-void elements whose children were all filtered out. If nothing remains, the document, selection and history stay unchanged.

```js
Transforms.insertFragment(editor, fragment, {
  filter: node => !Element.isElement(node) || node.type !== 'image',
})
```

#### `Transforms.insertNodes(editor: Editor, nodes: Node | Node[], options?)`

Atomically insert `nodes` at the specified location or (if not defined) the current selection or (if not defined) the end of the document.

Options supported: `NodeOptions & {hanging?: boolean, select?: boolean}`.

For example, to insert at the very end, without replacing the current selection and regardless of block nesting, use

```javascript
Transforms.insertNodes(
  editor,
  { type: targetType, children: [{ text: '' }] },
  { at: [editor.children.length] }
)
```

#### `Transforms.removeNodes(editor: Editor, options?)`

Remove nodes at the specified location in the document. If no location is specified, remove the nodes in the selection.

Options supported: `NodeOptions & {hanging?: boolean}`

#### `Transforms.mergeNodes(editor: Editor, options?)`

Merge a node at the specified location with the previous node at the same depth. If no location is specified, use the selection. Resulting empty container nodes are removed. This includes containers emptied when the start of a range covers their last child, such as a block image inside a quote.

Merging elements throws if both have children and one contains blocks while the other contains text or inline nodes, unless `shouldMergeNodesRemovePrevNode` removes the previous node instead. The error names both paths and is raised before moving or removing the merge targets. An expanded `at` range can be deleted before this check.

With `voids: true`, deleting that expanded range uses its points inside void elements. An inline void at a range boundary is preserved if the range does not cover the whole node. If the range starts inside a block void and ends in a paragraph, the remaining paragraph text can become a child of the void and may be hidden by its renderer.

Options supported: `NodeOptions & {hanging?: boolean}`

#### `Transforms.splitNodes(editor: Editor, options?)`

Split nodes at the specified location. If no location is specified, split the selection.

Options supported: `NodeOptions & {height?: number, always?: boolean}`

#### `Transforms.wrapNodes(editor: Editor, element: Element, options?)`

Wrap nodes at the specified location in the `element` container. If no location is specified, wrap the selection.

Options supported: `NodeOptions & {hanging?: boolean, split?: boolean}`.

- `options.mode`: `'all'` is also supported.
- `options.split` indicates that it's okay to split a node in order to wrap the location. For example, if `ipsum` was selected in a `Text` node with `lorem ipsum dolar`, `split: true` would wrap the word `ipsum` only, resulting in splitting the `Text` node. If `split: false`, the entire `Text` node `lorem ipsum dolar` would be wrapped.

#### `Transforms.unwrapNodes(editor: Editor, options?)`

Unwrap nodes at the specified location. If necessary, the parent node is split. If no location is specified, use the selection.

Options supported: `NodeOptions & {hanging?: boolean, split?: boolean}`. For `options.mode`, `'all'` is also supported.

#### `Transforms.setNodes(editor: Editor, props: Partial<NullableProps<Node>> | ((node: Node, path: Path) => Partial<NullableProps<Node>>), options?)`

Set properties of nodes at the specified location. If no location is specified, use the selection. Optional node properties can be set to `null` to unset them.

If `props` contains `undefined` values, the node's corresponding property will also be set to `undefined` as opposed to ignored.

`props` can also be a function that receives each matched node and its path and returns the properties for that node, so new values can depend on old ones. Each node still gets one `set_node` operation, so undo works per node:

```javascript
Transforms.setNodes(editor, node => ({ indent: (node.indent ?? 0) + 1 }), {
  match: n => Element.isElement(n) && n.type === 'paragraph',
})
```

`children` and `text` in `props` are ignored, since they hold a node's content rather than its properties. To change content, use `insertNodes`, `removeNodes` or the text transforms.

With `replace: true`, every other property of each matched node is removed in the same operation, so the node ends up with exactly `props` (plus its `children` or `text`). Use it to change a node into a different type without carrying over properties that only made sense for the old type, such as turning `{ type: 'callout', color: 'blue' }` into `{ type: 'paragraph' }`. Undo restores the removed properties.

Options supported: `NodeOptions & {hanging?: boolean, split?: boolean, replace?: boolean}`. For `options.mode`, `'all'` is also supported.

#### `Transforms.unsetNodes(editor: Editor, props: string | string[], options?)`

Unset properties of nodes at the specified location. If no location is specified, use the selection.

Options supported: `NodeOptions & {hanging?: boolean, split?: boolean}`. For `options.mode`, `'all'` is also supported.

#### `Transforms.liftNodes(editor: Editor, options?)`

Lift nodes at the specified location upwards in the document tree. If necessary, the parent node is split. If no location is specified, use the selection.

Options supported: `NodeOptions & {height?: number}`. `height` defaults to `1` and must be a non-negative integer. A height of `0` does nothing; larger heights lift each matched node through that many ancestors, stopping at the top level. A node that is already at the top level cannot be lifted. For `options.mode`, `'all'` is also supported.

If `match` throws, `liftNodes` releases its temporary path references and rethrows the error before lifting any nodes.

#### `Transforms.moveNodes(editor: Editor, options)`

Move the nodes from an origin to a destination. A destination must be specified in the `options`. If no origin is specified, move the selection.

`to` is the path the node ends up at once the move is done, not the path it is inserted before. For example, with four blocks `1 2 3 4`, moving `[0]` to `[2]` gives `2 3 1 4`. When `match` selects several nodes, they are moved one at a time: the first one to `to`, and each of the others right after the one before it.

Options supported: `NodeOptions & {to: Path}`. For `options.mode`, `'all'` is also supported.

### Selection transforms

Transforms that operate on the document's selection.

#### `Transforms.collapse(editor: Editor, options?)`

Collapse the selection to a single point.

Options: `{edge?: 'anchor' | 'focus' | 'start' | 'end'}`

#### `Transforms.select(editor: Editor, target: Location)`

Set the selection to a new value specified by `target`. When a selection already exists, this method is just a proxy for `setSelection` and will update the existing value.

For example, to set the selection to the entire contents of the editor:

```javascript
Transforms.select(editor, {
  anchor: Editor.start(editor, []),
  focus: Editor.end(editor, []),
})
```

#### `Transforms.deselect(editor: Editor)`

Unset the selection.

#### `Transforms.move(editor: Editor, options?)`

Move the selection's point forward or backward.

Options: `{distance?: number, unit?: 'offset' | 'character' | 'word' | 'line', reverse?: boolean, edge?: 'anchor' | 'focus' | 'start' | 'end'}`

#### `Transforms.setPoint(editor: Editor, props: Partial<Point>, options?)`

Set new properties on one of the selection's points.

Options: `{edge?: 'anchor' | 'focus' | 'start' | 'end'}`

#### `Transforms.setSelection(editor: Editor, props: Partial<Range>)`

Set new properties on an active selection. Since the value is a `Partial<Range>`, this method can only handle updates to an existing selection. If there is no active selection the operation will be void. Use `select` if you'd like to create a selection when there is none.

### Text transforms

Transforms that operate on text.

#### `Transforms.delete(editor: Editor, options?)`

Delete text in the document.

When deleting at the selection removes every node in the editor, for example a selected image, an empty block is left in their place and selected. If empty containers remain, for example a quote that held only the selected image, the selection moves into the first one. With an explicit `at`, no block is added.

Options: `{at?: Location, distance?: number, unit?: 'character' | 'word' | 'line' | 'block', reverse?: boolean, hanging?: boolean, voids?: boolean}`

#### `Transforms.insertText(editor: Editor, text: string, options?)`

Insert a string of text at the specified location or (if not defined) the current selection or (if not defined) the end of the document.

Options: `{at?: Location, voids?: boolean}`

### Editor transforms

#### `Transforms.transform(editor: Editor, transform: Transform)`

Transform the `editor` by an `operation`.

## Selecting transform results

`insertNodes`, `insertFragment`, `insertText`, `splitNodes`, `moveNodes` and `liftNodes` accept `select?: boolean`. Use `select: true` to move the caret to the result even when supplying an explicit `at`:

```js
Transforms.insertText(editor, 'hello', {
  at: { path: [1, 0], offset: 0 },
  select: true,
})
```

Insertions select the end of the inserted content. Splitting selects the start of the new content after the split. Moving or lifting selects the end of the last moved node. Insertion and splitting select by default only when `at` is omitted. `moveNodes` and `liftNodes` preserve their existing default: the selection follows moved content, keeping its offsets and direction, without explicitly selecting the end.

With `select: false`, these transforms do not explicitly select their result. The existing selection is still transformed by operations, so its paths and offsets can change when content moves or text is inserted. An explicit `at` without `select: true` leaves an unrelated selection in place.

Other transforms retain their existing selection behavior; property changes and wrapping, unwrapping, merging or removing nodes do not gain a new result-selection option.

`insertText` preserves a null selection by default; use `select: true` to create a caret after inserting into an unfocused document.
