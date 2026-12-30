---
'slate': patch
---

Delete a block void, such as an image, when the selection ends at the start of the block after it. Typing, pasting, inserting nodes, `Editor.insertBreak` and `Transforms.delete` replaced the text before the void but left the void in place. `Editor.unhangRange` is unchanged.
