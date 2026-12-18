---
'slate': patch
---

Keep the remaining characters at the deletion point when backspacing over a Thai or Indic grapheme at an explicit location, even when another range is selected. Count Unicode code points so backspacing across a neighboring emoji does not split a surrogate pair.
