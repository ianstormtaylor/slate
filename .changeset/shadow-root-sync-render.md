---
'slate-react': patch
---

Render editor changes synchronously when the editor lives in a shadow root. Browsers hide `window.event` from listeners inside shadow trees, so React gave typing there default priority and rendered late. A Shift+Arrow selection made right after typing could then be dropped, and the next keystroke landed at the old caret.
