---
'slate-react': patch
---

Make `withReact` generic over `Editor` instead of `BaseEditor`, matching `withHistory`, so it works with `CustomTypes` editor declarations.
