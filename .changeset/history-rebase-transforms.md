---
'slate-history': patch
---

Fix rebasing undo and redo over changes made without saving. Splits, merges, moves, property changes and node removals now transform against each other consistently, so undo and redo no longer throw or restore stale content after concurrent edits.
