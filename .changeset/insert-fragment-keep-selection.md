---
'slate': patch
---

Keep the selection in place when `Transforms.insertFragment` fills an empty block through `at`. The selection moved to a neighboring block, or became `null` when the empty block was the only one.
