---
'slate': minor
---

Add an optional `shouldPreserve` predicate to `insertFragment` so callers can keep selected block containers, such as tables, intact while still merging lists. The default paste behavior is unchanged.
