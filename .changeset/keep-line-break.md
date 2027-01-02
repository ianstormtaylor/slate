---
'slate-dom': patch
---

Deleting a line backward (Cmd+Backspace on a Mac) keeps the line break before it. In a block with soft breaks, it also deleted that line break, so what was left of the line joined the line above.
