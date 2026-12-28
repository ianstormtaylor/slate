---
'slate': patch
---

Fix `Editor.nodes` with `universal: true` when a matching node contains another matching node. It returned nothing if there was more text in the outer node after the inner one, even though every text was inside a match.
