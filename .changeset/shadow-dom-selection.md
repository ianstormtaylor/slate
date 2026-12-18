---
'slate-dom': patch
'slate-react': patch
---

Resolve selections, focus restoration, and composing word ranges inside nested Shadow DOM roots using `getComposedRanges` and ShadowRoot-aware lookups, and update `Editable` selection sync in `slate-react` (using the new `slate-dom` helpers) so WebKit/Safari preserves backward selection direction in Shadow DOM.
