---
'slate': patch
---

Keep a valid insertion point when typing or pasting over a range whose two endpoints are removed with read-only elements.

When Slate needs a new block at the insertion point, it creates an empty block with no properties other than `children`. Editors that require a block `type` or other fields should supply them in `normalizeNode`.
