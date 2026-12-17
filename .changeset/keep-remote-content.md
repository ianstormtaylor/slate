---
'slate-history': minor
---

Add a `keepRemoteContent` option to `withHistory`. When it's on, undo and redo remove only what this editor added and keep content applied without saving, such as other users' typing inside a block you inserted. It's off by default, so existing editors behave the same.
