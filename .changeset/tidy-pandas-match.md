---
'slate': patch
---

Fix `Node.matches` so it matches custom properties on element and text nodes instead of requiring `children` or `text` to be present in the props.
