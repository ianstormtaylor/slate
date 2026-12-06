---
'slate-react': patch
---

Preserve a newer browser selection when the editor renders before the browser dispatches `selectionchange`. This prevents rapid Shift+Arrow navigation from losing a character of the selection.
