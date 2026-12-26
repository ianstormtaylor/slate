---
'slate': patch
---

Make operations on many nodes faster, such as adding a mark to a long selection or inserting nodes in a loop inside `Editor.withoutNormalizing`. Dirty paths that an operation does not move are no longer copied and indexed again.
