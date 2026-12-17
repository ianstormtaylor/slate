---
'slate': minor
---

The `blockEntry` passed to `insertFragment`'s `filter` now reflects the destination block before the selection is replaced. If the filter rejects the entire fragment, the document, selection and history stay unchanged.
