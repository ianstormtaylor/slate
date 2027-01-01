---
'slate': patch
---

Fix `Transforms.splitNodes` with a path to a void, or to a node that starts with one. It now splits right before that node, like it does for any other path. This also fixes `Transforms.liftNodes` and `Transforms.unwrapNodes`. For example, lifting a list item no longer leaves an empty item behind when the next item starts with an image.
