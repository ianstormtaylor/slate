---
'slate': patch
---

Moving or deleting by character now treats CR LF as one character and always breaks around other line breaks and control characters (UAX #29 GB3, GB4 and GB5), so deleting backward after `\r\n` removes both, and a combining mark after a newline is no longer deleted together with it.
