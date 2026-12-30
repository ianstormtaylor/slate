---
'slate-dom': patch
---

Copy a node object that is used more than once inside one inserted node or initial value, such as a table row built from one empty cell. The repeated nodes shared a React key and a path, so React warned about duplicate keys and a click in one cell could put the caret in another.
