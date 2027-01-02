---
'slate-dom': patch
---

Deleting a line backward (Cmd+Backspace on a Mac) on an empty last line no longer deletes the whole block when the block also starts with a line break. It now deletes only the line break before the caret.
