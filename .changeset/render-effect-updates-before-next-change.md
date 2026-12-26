---
'slate-react': patch
---

Stop React from throwing "Maximum update depth exceeded" when changes arrive in a fast burst, such as dictation, a text expander, or a held key on a slow page. A component that sets state from an effect on every change left a default-priority update pending after each synchronous render, and React counted each of those renders as a nested update until it reached its limit of 50. Slate now renders those pending updates right after the change.
