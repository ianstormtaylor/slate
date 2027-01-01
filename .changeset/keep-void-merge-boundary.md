---
'slate': patch
---

Honor `voids: true` when `Transforms.mergeNodes` deletes an expanded range. This preserves inline voids touched only at a boundary. When a range starts inside a block void, the remaining text can merge into that void instead of a paragraph.
