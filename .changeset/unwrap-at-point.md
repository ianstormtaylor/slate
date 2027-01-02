---
'slate': patch
---

Respect `split: true` in `Transforms.unwrapNodes` when `at` is a point. It now gives the same result as a collapsed range at that point. Before, the whole matched wrapper was unwrapped.
