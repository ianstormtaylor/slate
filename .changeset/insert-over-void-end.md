---
'slate': patch
---

Replace the selection in `Editor.insertText`, `Transforms.insertText` and `Transforms.insertFragment` when it ends in a void, such as a mention or an image. Nothing was typed or pasted before. When it goes from a void to a read-only inline in a later block, the text now goes in that block instead of a new one. A range inside a single void is still left alone.
