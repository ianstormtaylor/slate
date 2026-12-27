---
'slate': patch
---

Return the nearest position from `Editor.after` and `Editor.before` when the location is inside a non-selectable element. They were one step too far, so pressing Backspace on a clicked non-selectable image left the caret one character before the end of the previous block, and moving right from a non-selectable mention skipped a character.
