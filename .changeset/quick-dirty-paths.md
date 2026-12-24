---
'slate': patch
---

Make large batches of inserts, removals, splits, merges and moves much faster, such as undoing the deletion of a whole document. The time spent tracking the changed nodes no longer grows with the square of the batch size.
