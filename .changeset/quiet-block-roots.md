---
'slate': patch
---

Avoid rechecking every top-level block after text edits when using Slate's default `isInline`. Forced normalization and custom inline rules still check the full root.
