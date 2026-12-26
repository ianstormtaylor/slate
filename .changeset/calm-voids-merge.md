---
'slate': patch
---

Fix `Transforms.mergeNodes` throwing "Cannot use 'in' operator to search for 'anchor' in null" when the selection ends in a void. Text after a selected inline void is now merged. When a block void at the end is removed there is nothing to merge, so only the selection is deleted, and an editor that would be left without children gets an empty block.
