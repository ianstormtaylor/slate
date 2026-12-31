---
'slate-react': patch
---

Fix a crash when the component around `Editable` renders during a composition and passes a new `renderLeaf` together with a new `onDOMBeforeInput` or `ref`, as inline functions do.
