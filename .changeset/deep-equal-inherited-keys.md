---
'slate': patch
---

Fix `isDeepEqual` treating keys that only exist on `Object.prototype` (such as `constructor`) as present on the first object.
