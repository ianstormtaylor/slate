# withReact

Adds React and DOM specific behaviors to the editor.

### `withReact<T extends Editor>(editor: T, clipboardFormatKey = 'x-slate-fragment'): T & ReactEditor`

When used with withHistory, withReact should be applied outside. For example:

```typescript
const [editor] = useState(() => withReact(withHistory(createEditor())))
```

##### `clipboardFormatKey` option

The `clipboardFormatKey` option allows you to customize the `DataTransfer` type when Slate data is copied to the clipboard. By default, it is `application/x-slate-fragment` but it can be customized using this option.

Use different keys for editors with incompatible schemas so that pasting between them does not insert unsupported nodes.

If a browser drops the custom MIME type, Slate can still recover the fragment from HTML copied with the same key. A different key falls back to plain text when available.

The default format keeps the original `data-slate-fragment` attribute. Older versions used this attribute for every key. A default editor skips an older custom fragment if a different application MIME type carries the same data. If only the old HTML survives, its key is unknown and Slate treats it as the default format.

When copying between older and newer editors with the same custom key, the matching MIME type must survive for rich paste to work.
