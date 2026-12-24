---
'slate': patch
---

Keep an inline void at the end of a range when the range ends at the start of another inline, such as a selection from the start of a block over a mention up to a link. `Editor.unhangRange` moved the end back over the void, so deleting the selection left it in place.
