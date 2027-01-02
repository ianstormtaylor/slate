---
'slate': patch
---

Fix `Transforms.wrapNodes` and `Transforms.setNodes` with `split: true` when the selection is in a block void or collapsed at the start of a block. Splitting a parent of these blocks threw an error, or also changed the block after the void.
