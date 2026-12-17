---
'slate-dom': minor
---

Respect `clipboardFormatKey` when recovering Slate fragments from HTML. Custom formats fall back to plain text when the HTML has no matching key and the custom MIME type is unavailable.
