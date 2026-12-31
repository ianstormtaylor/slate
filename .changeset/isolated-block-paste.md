---
'slate': patch
'slate-dom': patch
---

Keep pasted content inside an isolated block that holds text, such as a table cell. Pasting blocks into it with `insertFragment` replaced an empty cell or split a filled one, and pasting several lines of plain text added a cell for each line. The pasted blocks are now joined with line breaks.
