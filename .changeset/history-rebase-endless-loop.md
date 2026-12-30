---
'slate-history': patch
---

Fix an endless loop that ran out of memory when a node was moved into a new container, such as a block dragged into a new column, and a change applied without saving then removed the container it came from. The moved node stays, and that move can no longer be undone. Earlier steps still can.
