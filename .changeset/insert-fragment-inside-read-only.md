---
'slate': patch
---

Leave read-only elements alone in `Transforms.insertFragment`, as `insertText` does. Pasting with the caret inside one split a read-only inline in two, and threw an error in a read-only block. Pass `voids: true` to insert there anyway.
