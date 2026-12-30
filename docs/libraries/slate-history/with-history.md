# withHistory

The `withHistory` plugin adds the `HistoryEditor` to an `Editor` instance and keeps track of the operation history of a Slate editor as operations are applied to it, using undo and redo stacks.

#### `withHistory<T extends Editor>(editor: T, options?: WithHistoryOptions): T & HistoryEditor`

Add `HistoryEditor` interface to an instance of any `Editor`.

Options:

- `keepRemoteContent?: boolean`: when `true`, undo and redo remove only what this editor added, and keep content that arrived without saving, such as edits from other users. Defaults to `false`.

When used with `withReact`, `withHistory` should be applied inside. For example:

```javascript
const [editor] = useState(() => withReact(withHistory(createEditor())))
```

The plugin also overrides `editor.setChildren`. Each `Transforms.setChildren` call starts its own undo batch, including normalization, and does not merge with typing before or after the external update. A deep-equal update creates no history entry.

#### Undo and content from other users

Operations applied with `HistoryEditor.withoutSaving`, such as edits from other users in a collaborative editor, are not undoable. When one of them lands inside content that a saved step added, `withHistory` has to decide what undoing that step does to it.

By default, undoing a block you inserted removes the whole block, including any text other users typed inside it. Yjs and ProseMirror behave the same way.

With `keepRemoteContent: true`, undo removes only what you added and keeps other users' text in place, like Google Docs. For example, with two editors on the same document:

1. Editor A types "Base line", presses Enter, and types "AAA".
2. Editor B types "BBB" after "AAA".
3. Editor A undoes twice. The document reads "Base lineBBB".

Steps that split a block already work this way in both modes, because undoing a split merges the halves back together. The option changes what happens when a whole block was inserted, for example by `Transforms.insertNodes` or a paste. If editor A inserts a paragraph "AAA" and editor B types "BBB" at its end, undoing the insert removes "AAABBB" by default. With the option on, it leaves a paragraph with "BBB", and redo puts "AAA" back around it. If undo joins another user's text on either side of a bold span, redo puts the bold span back between the two parts. The same holds for text inside inlines such as links, and for blocks other users add inside a container you inserted.

Leave the option off when an undone block should disappear completely, for example in single-user editors or when inserted blocks are treated as one unit. Turn it on for collaborative editors where undo should never remove other people's work.
