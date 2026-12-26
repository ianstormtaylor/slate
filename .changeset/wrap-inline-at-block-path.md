---
'slate': patch
---

Wrap the matches of each block on their own when `wrapNodes` gets an inline element and the path of a node that contains blocks, instead of throwing or nesting the wrappers. Without a `match`, the text and inlines of each block are wrapped, as with a range.
