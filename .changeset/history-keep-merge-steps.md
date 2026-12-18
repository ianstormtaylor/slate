---
'slate-history': patch
---

Keep more undo and redo steps when they overlap changes made without saving. A merge now survives a remote split of the same block, and a removal that overlaps a merge splits the block back first. A move into a block someone else removed leaves the moved block in place instead of dropping the step.
