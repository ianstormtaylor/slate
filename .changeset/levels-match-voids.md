---
'slate': patch
---

Stop `Editor.levels` at void elements even when they do not match the filter. `Editor.above` and `Editor.elementReadOnly` no longer find an element inside a void unless you pass `voids: true`.
