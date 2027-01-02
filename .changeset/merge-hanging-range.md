---
'slate': patch
---

Pass `hanging: true` on when `Transforms.mergeNodes` deletes a range. Before, the delete could still move the end of a hanging range back.
