---
'slate': patch
---

Fix `isDeepEqual` treating an array and an object with the same entries (such as `[]` and `{}`) as equal, which made `Transforms.setChildren` skip the property change and normalization merge text nodes whose properties differed.
