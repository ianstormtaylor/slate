---
'slate': patch
---

Honor `voids` and `hanging` when `insertNodes` deletes the range being replaced. Editing inside a void with `voids: true` no longer removes the entire element.
