---
'slate': patch
---

Keep a range that ends in a void in `Editor.unhangRange`, instead of dropping the last text before the void. `Transforms.setNodes` and `Transforms.wrapNodes` now reach every selected block.
