---
'slate': patch
---

Check all descendants when `{ deep: true }` is passed to `isElement`, `isElementList`, `isAncestor`, `isNode`, `isNodeList` or `isEditor`. The checks stopped after one or two levels, so a value with an invalid node further down was accepted.
