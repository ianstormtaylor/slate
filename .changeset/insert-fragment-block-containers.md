---
'slate': minor
---

Add a `preserveBlockContainers` option to `insertFragment`. When it is enabled, a fragment whose first or last block contains other blocks (a table, a list, a container) is inserted whole and the destination block is split around it, instead of being unwrapped to its text. Text-only boundary blocks keep merging, so pasting prose is unchanged. The option is off by default because merging a boundary container is what makes pasting a list item into a list merge into the existing items.
