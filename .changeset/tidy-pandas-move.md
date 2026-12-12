---
'slate': patch
---

Throw when a `move_node` operation targets a destination past the end of its parent, instead of leaving the selection pointing at a path that does not exist or removing the node when the destination parent is missing.
