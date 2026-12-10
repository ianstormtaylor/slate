---
'slate-react': minor
---

Make `withReact` generic over `Editor` instead of `BaseEditor`, matching `withHistory`, so it works with `CustomTypes` editor declarations. A `BaseEditor`-typed argument is no longer accepted, pass an `Editor`-typed editor instead.
