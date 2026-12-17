---
'slate-history': patch
---

Make `transformOperations` iterative to avoid call stack overflows when rebasing large batches, and preserve selection-only empty batches during history rebase.
