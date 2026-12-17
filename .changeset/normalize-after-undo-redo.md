---
'slate-history': patch
---

Rebase the history stacks over normalization that runs after `undo` and `redo`. Before, a redo or later undo could throw when normalization had removed or moved a node the step depended on.
