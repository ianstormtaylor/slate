---
'slate': patch
---

Stop at the edge of the word when moving or deleting by word from inside it. In Chinese, Japanese and Thai text the step could end inside or after the next word, so deleting forward from the middle of 大学 in 北京大学的学生 also removed 的. When a mention or other inline void sits between two words, the step no longer removes the void too.
