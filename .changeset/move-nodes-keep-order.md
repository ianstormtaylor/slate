---
'slate': patch
---

Keep the order of the nodes when `Transforms.moveNodes` moves several of them. The order changed when one of them was already at `to`, so moving the second and third block to `[1]` swapped them. Moving blocks of different depths to the end of the document threw an error.
