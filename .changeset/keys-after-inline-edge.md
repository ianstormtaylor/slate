---
'slate-react': patch
---

Typing and pasting replace a selection that starts or ends in an inline void or a read-only inline. With a selection dragged back onto a mention, for example, Chrome ignored them, and some arrow keys too. Key presses now select around such an inline first.
