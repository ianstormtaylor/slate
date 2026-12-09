---
'slate-dom': patch
---

A pending Android text diff now stays a valid range when a `remove_text` operation overlaps its start or end, or removes the text around a pending insertion, instead of ending before its start.
