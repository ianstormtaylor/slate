---
'slate': patch
---

Fix `Transforms.insertFragment` throwing or removing the wrong content when it fills the selected empty block and the editor changes the document while the fragment is inserted, such as a plugin that enforces a maximum length. This was a regression in 0.148.5.
