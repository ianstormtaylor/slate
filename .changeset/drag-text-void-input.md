---
'slate-react': patch
---

Leave text drags in a text field inside a void to the browser, as copy and cut already do. Before, dragging text out of the field moved the whole void, and text dropped on the field went into the document next to the void. Text dragged out of the field is now copied into the document. Files and voids dragged onto the field are still handled by the editor.
