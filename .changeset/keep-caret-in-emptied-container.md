---
'slate': patch
---

Keep the selection when deleting the last content of an editor whose blocks are nested, such as the only image in a quote. The selection was set to null, so the caret disappeared and typing did nothing until the next click. It now moves into the emptied container. A normalizer that adds a block to an empty container no longer runs in this case, because the container already holds an empty text.
