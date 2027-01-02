---
'slate': patch
---

Fix `Editor.isStart` for ranges and points that start at an offset other than `0`, and `Editor.isEdge` for the start of such an expanded range.
