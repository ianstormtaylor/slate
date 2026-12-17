---
'slate': patch
---

With `voids: true`, point deletions now count text inside voids and read-only elements, including when the caret is next to them. Deleting across a block void boundary can merge the adjacent blocks.
