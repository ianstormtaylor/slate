---
'slate': patch
---

Delete the whole selection in `Transforms.delete` and `Editor.insertBreak` when it starts at the beginning of a block and ends in a void, such as a mention. The text before the void, and the void itself, were left behind. `Editor.insertBreak` now also inserts the break when the selection ends in an inline void. When the selection ends in a block void, `Editor.insertBreak` now leaves the caret at the start of the selection instead of leaving the selection expanded.
