---
'slate': patch
---

Return a node from `Node.nodes` at every path when the same object is used more than once, such as a table row built from one empty cell. Only the first one was returned, so `Editor.nodes`, `Editor.string` and `Editor.positions` skipped the others, and marks and other transforms on a selection changed only the first.
