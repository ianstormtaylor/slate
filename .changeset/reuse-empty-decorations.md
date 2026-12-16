---
'slate-react': patch
---

Reuse empty child decoration lists when typing leaves the child count unchanged, avoiding an allocation per sibling on every keystroke.
