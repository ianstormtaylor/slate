# slate-history

## 0.148.5

### Patch Changes

- [#6494](https://github.com/ianstormtaylor/slate/pull/6494) [`15b7a1a`](https://github.com/ianstormtaylor/slate/commit/15b7a1a284e352fd82d8de73ce0bfde7a69b923e) Thanks [@dylans](https://github.com/dylans)! - Fix an endless loop that ran out of memory when a node was moved into a new container, such as a block dragged into a new column, and a change applied without saving then removed the container it came from. The moved node stays, and that move can no longer be undone. Earlier steps still can.

- [#6488](https://github.com/ianstormtaylor/slate/pull/6488) [`f9bd27a`](https://github.com/ianstormtaylor/slate/commit/f9bd27aae7e872fe12a585d50aedfb1c446efe0a) Thanks [@yorhagengyue](https://github.com/yorhagengyue)! - With `keepRemoteContent`, redo restores the original formatting and text even when undo merged remote text on either side of a marked span.

- [#6487](https://github.com/ianstormtaylor/slate/pull/6487) [`2ed884c`](https://github.com/ianstormtaylor/slate/commit/2ed884cddef146c147d939a6a6fb7c65689fa6d6) Thanks [@34823](https://github.com/34823)! - Return `false` from `HistoryEditor.isHistoryEditor` for `null` or `undefined` instead of throwing.

- [#6476](https://github.com/ianstormtaylor/slate/pull/6476) [`5d09366`](https://github.com/ianstormtaylor/slate/commit/5d093663a83a4ffdef93db9bdf796c316e7a6b51) Thanks [@Paxency](https://github.com/Paxency)! - Undo a run of Delete key presses in one step, as Backspace already does.

## 0.148.1

### Patch Changes

- [#6453](https://github.com/ianstormtaylor/slate/pull/6453) [`13c8584`](https://github.com/ianstormtaylor/slate/commit/13c8584995b89696e390ce3bd1bad71af2fab605) Thanks [@dylans](https://github.com/dylans)! - With `keepRemoteContent`, undoing an inserted block keeps remote typing in every leaf, not only the first leaf typed into.

## 0.148.0

### Minor Changes

- [#6440](https://github.com/ianstormtaylor/slate/pull/6440) [`6d83858`](https://github.com/ianstormtaylor/slate/commit/6d83858c3930939011fb040567a5718d21bb860c) Thanks [@dylans](https://github.com/dylans)! - Add a `keepRemoteContent` option to `withHistory`. When it's on, undo and redo remove only what this editor added and keep content applied without saving, such as other users' typing inside a block you inserted. It's off by default, so existing editors behave the same.

### Patch Changes

- [#6411](https://github.com/ianstormtaylor/slate/pull/6411) [`07dc06d`](https://github.com/ianstormtaylor/slate/commit/07dc06ded7909455333a895fa2bff1266521f4e0) Thanks [@HaibaraAiAPTX](https://github.com/HaibaraAiAPTX)! - Make `transformOperations` iterative to avoid call stack overflows when rebasing large batches, and preserve selection-only empty batches during history rebase.

- [#6439](https://github.com/ianstormtaylor/slate/pull/6439) [`e23d30e`](https://github.com/ianstormtaylor/slate/commit/e23d30ef7bbba1e61b2868b8c5054707fa9fee49) Thanks [@dylans](https://github.com/dylans)! - Keep more undo and redo steps when they overlap changes made without saving. A merge now survives a remote split of the same block, and a removal that overlaps a merge splits the block back first. A move into a block someone else removed leaves the moved block in place instead of dropping the step.

- [#6438](https://github.com/ianstormtaylor/slate/pull/6438) [`6e5b6e0`](https://github.com/ianstormtaylor/slate/commit/6e5b6e0d402d55d97c4d4740a5aef542b74dd02f) Thanks [@dylans](https://github.com/dylans)! - Fix rebasing undo and redo over changes made without saving. Splits, merges, moves, property changes and node removals now transform against each other consistently, so undo and redo no longer throw or restore stale content after concurrent edits.

- [#6437](https://github.com/ianstormtaylor/slate/pull/6437) [`461e5dc`](https://github.com/ianstormtaylor/slate/commit/461e5dc9fc6128eefdc635d476c331daaccf2f37) Thanks [@dylans](https://github.com/dylans)! - Rebase the history stacks over normalization that runs after `undo` and `redo`. Before, a redo or a later undo could throw when normalization had removed or moved a node the step depended on. Nodes a normalizer adds at the same index as a history node now go after it, so trailing-block normalizers no longer shift history past the end of the document.

- [#6406](https://github.com/ianstormtaylor/slate/pull/6406) [`2b5bb02`](https://github.com/ianstormtaylor/slate/commit/2b5bb02ec31f2a60bf381412050396e2ec75fdd4) Thanks [@advance-hub](https://github.com/advance-hub)! - Keep undo and redo history intact when Slate rejects a saved operation before applying it.

- [#6421](https://github.com/ianstormtaylor/slate/pull/6421) [`72aa420`](https://github.com/ianstormtaylor/slate/commit/72aa420f4aca08bcece7ce0adf809b804de37dff) Thanks [@advance-hub](https://github.com/advance-hub)! - Drop an incompatible undo or redo step instead of throwing when an unsaved edit moves a merge target to the first child.

## 0.147.11

### Patch Changes

- [#6414](https://github.com/ianstormtaylor/slate/pull/6414) [`61f791d`](https://github.com/ianstormtaylor/slate/commit/61f791d4307737e532a6cde9eeeb6cffadd6f1c2) Thanks [@advance-hub](https://github.com/advance-hub)! - Speed up large synchronous edits by looking for the last saved operation from the end of the pending operations list.

## 0.144.0

### Minor Changes

- [#6323](https://github.com/ianstormtaylor/slate/pull/6323) [`075a4a0`](https://github.com/ianstormtaylor/slate/commit/075a4a05ff53d649b582e492350d5b82a6fad4c3) Thanks [@dylans](https://github.com/dylans)! - Undo and redo now account for changes applied with `HistoryEditor.withoutSaving`. Saved steps are moved past each unsaved operation, so inserting a block above earlier typing, or inserting text before it, no longer makes undo remove the wrong characters. Steps whose content was removed, or that can no longer be applied, are dropped instead of changing other content.

- [#6314](https://github.com/ianstormtaylor/slate/pull/6314) [`64b036b`](https://github.com/ianstormtaylor/slate/commit/64b036b10d2b75017ba6562db868e7b0bcb0cdef) Thanks [@dylans](https://github.com/dylans)! - Add `Transforms.setChildren(editor, children)` and the overridable `editor.setChildren` method, which apply an outside document through Slate operations instead of replacing `editor.children`. Unchanged nodes are kept, matched by identity or deep equality; shared nodes move with `move_node`; and text changes become `insert_text`/`remove_text`, so the selection, refs and history stay valid.

  `withHistory` records each `setChildren` call as one undo step, separate from typing before and after it.

  `BaseEditor` now requires `setChildren`. `createEditor` supplies it, but editors built by hand and test mocks must add it.

## 0.140.0

### Patch Changes

- [#6308](https://github.com/ianstormtaylor/slate/pull/6308) [`15064b5`](https://github.com/ianstormtaylor/slate/commit/15064b541c9cc066fed40ef988a158c4e4595ea1) Thanks [@dylans](https://github.com/dylans)! - Keep a transform's normalization in the same undo step inside `HistoryEditor.withoutMerging`. Undo steps now start only when the document is normalized, so undoing them no longer throws `Cannot find descendant at path` or restores a selection that points at a missing node.

## 0.139.0

### Patch Changes

- [#6301](https://github.com/ianstormtaylor/slate/pull/6301) [`9ac0e7f`](https://github.com/ianstormtaylor/slate/commit/9ac0e7f357b44c5f4ee9dc70ac7200b7f4089c77) Thanks [@dylans](https://github.com/dylans)! - Restore a saved history selection on undo and redo even when the current selection is null, including undo after removing the final block.

## 0.128.1

### Patch Changes

- [#6063](https://github.com/ianstormtaylor/slate/pull/6063) [`6ec6ab5c`](https://github.com/ianstormtaylor/slate/commit/6ec6ab5c7a8cf7771990c40eab8b1a99532c2b88) Thanks [@suyash-vyas](https://github.com/suyash-vyas)! - Fix `HistoryEditor.withMerging`, `HistoryEditor.withNewBatch` and `HistoryEditor.withoutMerging` leaving the history flags corrupted when `fn` throws, and a nested `withNewBatch` that applies no operation clearing the pending split of the enclosing `withNewBatch`.

## 0.115.0

### Patch Changes

- [#5866](https://github.com/ianstormtaylor/slate/pull/5866) [`7f5f9e1c`](https://github.com/ianstormtaylor/slate/commit/7f5f9e1c626e61ec476087212b22ee9ff86538e4) Thanks [@nabbydude](https://github.com/nabbydude)! - Fix certain undos undoing more than they should

- [#5862](https://github.com/ianstormtaylor/slate/pull/5862) [`98b115b7`](https://github.com/ianstormtaylor/slate/commit/98b115b7e1ce8a9bfec57f80bcb9a4e11152eca5) Thanks [@12joan](https://github.com/12joan)! - Increase minimum `slate` version to `0.114.3`

- [#5859](https://github.com/ianstormtaylor/slate/pull/5859) [`72532fd2`](https://github.com/ianstormtaylor/slate/commit/72532fd2d7be594251ea26fefb5c1ce8337b76ed) Thanks [@12joan](https://github.com/12joan)! - Optimize `isElement`, `isText`, `isNodeList` and `isEditor` by removing dependency on `is-plain-object` and by performing shallow checks by default. To perform a full check, including all descendants, pass the `{ deep: true }` option to `isElement`, `isNodeList` or `isEditor`.

## 0.113.1

### Patch Changes

- [#5837](https://github.com/ianstormtaylor/slate/pull/5837) [`701d5f32`](https://github.com/ianstormtaylor/slate/commit/701d5f320f37733071150dd0f78201f3bf7bfdc9) Thanks [@ederzz](https://github.com/ederzz)! - fix: add try/finally block in withoutSaving method to ensure state restoration

## 0.110.3

### Patch Changes

- [#5747](https://github.com/ianstormtaylor/slate/pull/5747) [`0e1e4b4d`](https://github.com/ianstormtaylor/slate/commit/0e1e4b4dbf470d7ec795309e510ce683674a4ce5) Thanks [@zbeyens](https://github.com/zbeyens)! - Add `HistoryEditor.withNewBatch`

## 0.109.0

### Minor Changes

- [#5696](https://github.com/ianstormtaylor/slate/pull/5696) [`e5fed793`](https://github.com/ianstormtaylor/slate/commit/e5fed793e7ed592298af2fa1fc8d2dde21ebf326) Thanks [@felixfeng33](https://github.com/felixfeng33)! - Add `withMerging`

## 0.100.0

### Minor Changes

- [#5528](https://github.com/ianstormtaylor/slate/pull/5528) [`c4c14882`](https://github.com/ianstormtaylor/slate/commit/c4c14882edf13828f6583a88e50754ce63583bd7) Thanks [@dylans](https://github.com/dylans)! - Update dependencies to React 18, Node 20, TS 5.2, etc.

## 0.93.0

### Minor Changes

- [#5382](https://github.com/ianstormtaylor/slate/commit/bab6943be9e0a307538c29a9dc5fcf23c09c5e40) Thanks [@reinvanimschoot](https://github.com/reinvanimschoot)! - Extracts history push to own function

## 0.86.0

### Patch Changes

- [#5197](https://github.com/ianstormtaylor/slate/pull/5197) [`70b64dc8`](https://github.com/ianstormtaylor/slate/commit/70b64dc8f10199658ac09bfef141b56187498652) Thanks [@jacobcarpenter](https://github.com/jacobcarpenter)! - Fix isHistory check.

## 0.85.0

### Minor Changes

- [#4717](https://github.com/ianstormtaylor/slate/pull/4717) [`d73026ee`](https://github.com/ianstormtaylor/slate/commit/d73026eed2d190da6153e91a914717978b155d8e) Thanks [@bryanph](https://github.com/bryanph)! - Changes how selections are stored in the history resulting in more consistent results

## 0.81.3

### Patch Changes

- [#5042](https://github.com/ianstormtaylor/slate/pull/5042) [`11a93e65`](https://github.com/ianstormtaylor/slate/commit/11a93e65de4b197a43777e575caf13d7a05d5dc9) Thanks [@bryanph](https://github.com/bryanph)! - Upgrade next.js and source-map-loader packages

## 0.66.0

### Patch Changes

- [#4500](https://github.com/ianstormtaylor/slate/pull/4500) [`50bb3d7e`](https://github.com/ianstormtaylor/slate/commit/50bb3d7e32d640957018831526235ca656963f1d) Thanks [@tubbo](https://github.com/tubbo)! - Upgrade `is-plain-object` to v5.0.0

## 0.65.3

### Patch Changes

- [#4430](https://github.com/ianstormtaylor/slate/pull/4430) [`748bf750`](https://github.com/ianstormtaylor/slate/commit/748bf7500557507a999796749cef28b0d1eb79d9) Thanks [@TheSpyder](https://github.com/TheSpyder)! - Removed unnecessary (and outdated) dependency on `immer`

## 0.62.0

### Minor Changes

- [#4154](https://github.com/ianstormtaylor/slate/pull/4154) [`7283c51f`](https://github.com/ianstormtaylor/slate/commit/7283c51feb83cb8522bc16efce09bb01c29400b9) Thanks [@ianstormtaylor](https://github.com/ianstormtaylor)! - **Start using [🦋 Changesets](https://github.com/atlassian/changesets) to manage releases.** Going forward, whenever a pull request is made that fixes or adds functionality to Slate, it will need to be accompanied by a changset Markdown file describing the change. These files will be automatically used in the release process when bump the versions of Slate and compiling the changelog.

### Patch Changes

- [`c6002024`](https://github.com/ianstormtaylor/slate/commit/c60020244b9d25094edb0ffcca8b49dead9b31dc) Thanks [@ianstormtaylor](https://github.com/ianstormtaylor)! - Fixed history logic to not store focus and blur selection changes in the history.
