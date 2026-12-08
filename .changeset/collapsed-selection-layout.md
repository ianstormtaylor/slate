---
'slate-dom': patch
---

`toSlateRange` no longer reads `Selection.isCollapsed` when the selection has a single range. Reading it asks the browser for the current range, which forces a layout in Chromium: one read took 69-73ms on a 4MB document, and the read happens on every selection change, so typing paid it once per keystroke. A selection with one range is collapsed exactly when its anchor and focus are equal, which is what the ShadowRoot and Firefox branches already compared.
