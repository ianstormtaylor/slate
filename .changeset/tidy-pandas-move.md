---
'slate': patch
---

`Transforms.moveNodes` with a destination at the parent's length now moves the node to the end instead of leaving the selection pointing at a path that does not exist. A `move_node` operation with a destination past the end of its parent, or inside a missing node, now throws before the node is removed.
