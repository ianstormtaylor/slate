---
'slate': patch
---

Move the selection out of a removed node without scanning the document from the start, so undoing a large paste no longer takes quadratic time.
