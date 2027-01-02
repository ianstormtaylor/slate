---
'slate-react': patch
---

Key presses now start from where the caret is. Selection changes reach `editor.selection` a little later than they happen, so a key pressed right after holding an arrow key could act on an earlier position: ArrowLeft or ArrowRight jumped back a line or more, and Backspace after moving past an image deleted the image. Key presses now process any pending selection change first, before an `onKeyDown` handler runs.
