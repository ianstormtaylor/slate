---
'slate': patch
---

Keep an empty block when the selection covers every node in the editor and all of them are removed, such as a selection from one image to another. Deleting the selection or inserting a break left an editor with no children, and inserting nodes threw "Cannot get the start point in the node at path [] because it has no start text node".
