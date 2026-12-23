---
'slate': patch
---

Remove the emptied container after `Transforms.mergeNodes` moves out a block that has several children, such as a list item with an inline link. Deleting or pressing Backspace across the boundary no longer leaves an empty list or quote behind, and `insertBreak` no longer throws "Cannot get the end point in the node at path []" when the selection ends inside an inline void in that block.
