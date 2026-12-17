---
'slate-history': patch
---

Rebase the history stacks over normalization that runs after `undo` and `redo`. Before, a redo or a later undo could throw when normalization had removed or moved a node the step depended on. Nodes a normalizer adds at the same index as a history node now go after it, so trailing-block normalizers no longer shift history past the end of the document.
