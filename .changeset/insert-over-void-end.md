---
'slate': patch
---

Replace the selection in `Editor.insertText`, `Transforms.insertText` and `Transforms.insertFragment` when it ends in a void, such as a mention or an image. Nothing was typed or pasted before. A range inside a single void is still left alone.
