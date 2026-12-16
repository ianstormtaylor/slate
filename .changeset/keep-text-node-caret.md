---
'slate-react': patch
---

Keep the leaf's DOM text node when an edit only inserts characters at a collapsed selection. Assigning `textContent` replaced the node, so Chromium moved the caret out of the leaf and Slate wrote the selection back with `setBaseAndExtent`; on a long document that write forced a synchronous layout of the page (about 70ms) after every keystroke. The caret now stays in the existing node and the browser advances it by the inserted characters. Expanded selections, IME composition, Android and changes that are not an insertion at the caret still replace the content.
