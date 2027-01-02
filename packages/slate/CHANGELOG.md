# slate

## 0.148.8

### Patch Changes

- [#6516](https://github.com/ianstormtaylor/slate/pull/6516) [`8746bf3`](https://github.com/ianstormtaylor/slate/commit/8746bf37e3b02aa0476d6cb604a2c1a6b5a26282) Thanks [@leninworld](https://github.com/leninworld)! - Fix `Editor.isStart` for ranges and points that start at an offset other than `0`, and `Editor.isEdge` for the start of such an expanded range.

- [#6475](https://github.com/ianstormtaylor/slate/pull/6475) [`911f352`](https://github.com/ianstormtaylor/slate/commit/911f352ed88d1f4a8fe585575d3cc70223f4954b) Thanks [@victor-studios](https://github.com/victor-studios)! - Replace the selection in `Editor.insertText`, `Transforms.insertText` and `Transforms.insertFragment` when it ends in a void, such as a mention or an image. Nothing was typed or pasted before. When it goes from a void to a read-only inline in a later block, the text now goes in that block instead of a new one. A range inside a single void is still left alone.

- [#6515](https://github.com/ianstormtaylor/slate/pull/6515) [`7a326d5`](https://github.com/ianstormtaylor/slate/commit/7a326d5189a1ee17345eaa3a39793ef7083d5cb7) Thanks [@BackendCat](https://github.com/BackendCat)! - Stop `Editor.levels` at void elements even when they do not match the filter. `Editor.above` and `Editor.elementReadOnly` no longer find an element inside a void unless you pass `voids: true`.

- [#6521](https://github.com/ianstormtaylor/slate/pull/6521) [`6014129`](https://github.com/ianstormtaylor/slate/commit/60141294d6981b9abdc192302a9a0f633800981f) Thanks [@leninworld](https://github.com/leninworld)! - Pass `hanging: true` on when `Transforms.mergeNodes` deletes a range. Before, the delete could still move the end of a hanging range back.

- [#6520](https://github.com/ianstormtaylor/slate/pull/6520) [`451ac72`](https://github.com/ianstormtaylor/slate/commit/451ac72fbf7e3ca314c516b1406a32a062432063) Thanks [@Omar-Ayman-Ali](https://github.com/Omar-Ayman-Ali)! - Fix `Transforms.wrapNodes` and `Transforms.setNodes` with `split: true` when the selection is in a block void or collapsed at the start of a block. Splitting a parent of these blocks threw an error, or also changed the block after the void.

- [#6478](https://github.com/ianstormtaylor/slate/pull/6478) [`aef37bc`](https://github.com/ianstormtaylor/slate/commit/aef37bc54f837614615d847c5674aa40730c4a3e) Thanks [@Ayush277](https://github.com/Ayush277)! - Keep a range that ends in a void in `Editor.unhangRange`, instead of dropping the last text before the void. `Transforms.setNodes` and `Transforms.wrapNodes` now reach every selected block.

- [#6519](https://github.com/ianstormtaylor/slate/pull/6519) [`74fa0d2`](https://github.com/ianstormtaylor/slate/commit/74fa0d21f49e9f8978141b71281b449985ae8bcb) Thanks [@leninworld](https://github.com/leninworld)! - Respect `split: true` in `Transforms.unwrapNodes` when `at` is a point. It now gives the same result as a collapsed range at that point. Before, the whole matched wrapper was unwrapped.

## 0.148.7

### Patch Changes

- [#6500](https://github.com/ianstormtaylor/slate/pull/6500) [`9e2087c`](https://github.com/ianstormtaylor/slate/commit/9e2087c3232c27d78f22b4c8a502054aaf174229) Thanks [@AyazAI](https://github.com/AyazAI)! - Leave read-only elements alone in `Transforms.insertFragment`, as `insertText` does. Pasting with the caret inside one split a read-only inline in two, and threw an error in a read-only block. Pass `voids: true` to insert there anyway.

- [#6510](https://github.com/ianstormtaylor/slate/pull/6510) [`2b6a0bf`](https://github.com/ianstormtaylor/slate/commit/2b6a0bff7dc4190af2cd3deefc9ce806d6e322b4) Thanks [@Mort1d](https://github.com/Mort1d)! - Keep pasted content inside an isolated block that holds text, such as a table cell. Pasting blocks into it with `insertFragment` replaced an empty cell or split a filled one, and pasting several lines of plain text added a cell for each line. The pasted blocks are now joined with line breaks.

- [#6495](https://github.com/ianstormtaylor/slate/pull/6495) [`68ea944`](https://github.com/ianstormtaylor/slate/commit/68ea944a04dc70a02ca95c9e27f351e2fa647951) Thanks [@fireheartjerry](https://github.com/fireheartjerry)! - Honor `voids: true` when `Transforms.mergeNodes` deletes an expanded range. This preserves inline voids touched only at a boundary. When a range starts inside a block void, the remaining text can merge into that void instead of a paragraph.

- [#6504](https://github.com/ianstormtaylor/slate/pull/6504) [`22e9490`](https://github.com/ianstormtaylor/slate/commit/22e9490d3cddc7509cbf7d3c4c40bd941e669830) Thanks [@skybleak333](https://github.com/skybleak333)! - `Editor.marks` returns the marks that typing gets when the caret is right after an inline void or a read-only inline, such as a mention, instead of the marks of the text before it.

- [#6511](https://github.com/ianstormtaylor/slate/pull/6511) [`246126f`](https://github.com/ianstormtaylor/slate/commit/246126fac528588f354a689ad33b30a1df0deffd) Thanks [@NNFall](https://github.com/NNFall)! - Release temporary path references when a `match` callback throws during `Transforms.liftNodes`.

- [#6507](https://github.com/ianstormtaylor/slate/pull/6507) [`40e74b4`](https://github.com/ianstormtaylor/slate/commit/40e74b4f22f16c9f05c486c40f5140957e384648) Thanks [@dayfarer](https://github.com/dayfarer)! - Fix `Transforms.splitNodes` with a path to a void, or to a node that starts with one. It now splits right before that node, like it does for any other path. This also fixes `Transforms.liftNodes` and `Transforms.unwrapNodes`. For example, lifting a list item no longer leaves an empty item behind when the next item starts with an image.

## 0.148.6

### Patch Changes

- [#6496](https://github.com/ianstormtaylor/slate/pull/6496) [`a39aa02`](https://github.com/ianstormtaylor/slate/commit/a39aa02f948c30fa892b00b3bad14663dd76c25b) Thanks [@dylans](https://github.com/dylans)! - Fix `Transforms.insertFragment` throwing or removing the wrong content when it fills the selected empty block and the editor changes the document while the fragment is inserted, such as a plugin that enforces a maximum length. This was a regression in 0.148.5.

## 0.148.5

### Patch Changes

- [#6482](https://github.com/ianstormtaylor/slate/pull/6482) [`bde1c8f`](https://github.com/ianstormtaylor/slate/commit/bde1c8fbe1ac2937ef86ef6ef11170bac23f9276) Thanks [@waw666waw666](https://github.com/waw666waw666)! - Keep Kannada, Tulu-Tigalari, Ahom, Sharada, Kawi and Gurung Khema spacing marks, and Tulu-Tigalari and Kawi prepend signs, in the same grapheme cluster when moving or deleting by character. A Zanabazar Square cluster-initial letter is no longer treated as a prepend sign.

- [#6485](https://github.com/ianstormtaylor/slate/pull/6485) [`498aeee`](https://github.com/ianstormtaylor/slate/commit/498aeee136f5e5b0da0fd2f488ec60baee44af2a) Thanks [@loocnguyn](https://github.com/loocnguyn)! - Keep the selection in place when `Transforms.insertFragment` fills an empty block through `at`. The selection moved to a neighboring block, or became `null` when the empty block was the only one.

- [#6483](https://github.com/ianstormtaylor/slate/pull/6483) [`f890e28`](https://github.com/ianstormtaylor/slate/commit/f890e28add2daf1d6be41d3204320625c732d411) Thanks [@garvit-pandia](https://github.com/garvit-pandia)! - Keep the selection when deleting the last content of an editor whose blocks are nested, such as the only image in a quote. The selection was set to null, so the caret disappeared and typing did nothing until the next click. It now moves into the emptied container. A normalizer that adds a block to an empty container no longer runs in this case, because the container already holds an empty text.

- [#6473](https://github.com/ianstormtaylor/slate/pull/6473) [`71ffebd`](https://github.com/ianstormtaylor/slate/commit/71ffebd39e68010cfd2f352e5220580aebb73d16) Thanks [@Bembaby](https://github.com/Bembaby)! - Fix `Transforms.mergeNodes` throwing or leaving an extra empty block when a selection starts in the only image in a quote and ends in the next paragraph.

- [#6484](https://github.com/ianstormtaylor/slate/pull/6484) [`0cc0d07`](https://github.com/ianstormtaylor/slate/commit/0cc0d07363a5cf7551f2025995eb051c3416ca45) Thanks [@loocnguyn](https://github.com/loocnguyn)! - Keep the order of the nodes when `Transforms.moveNodes` moves several of them. The order changed when one of them was already at `to`, so moving the second and third block to `[1]` swapped them. Moving blocks of different depths to the end of the document threw an error.

- [#6490](https://github.com/ianstormtaylor/slate/pull/6490) [`8648fff`](https://github.com/ianstormtaylor/slate/commit/8648fffdc98cb0a3eb4c1fa849f29cfa83f95fbe) Thanks [@NNFall](https://github.com/NNFall)! - Keep `Editor.word` from returning a range inside or across a read-only element.

- [#6471](https://github.com/ianstormtaylor/slate/pull/6471) [`d36ada8`](https://github.com/ianstormtaylor/slate/commit/d36ada8d05e6e896df4b6f9edc2d1463b319cf68) Thanks [@PettingFishV](https://github.com/PettingFishV)! - `Editor.marks` now reads the marks of a markable void inside an expanded selection, matching what `addMark` and `removeMark` change.

- [#6486](https://github.com/ianstormtaylor/slate/pull/6486) [`e7a996b`](https://github.com/ianstormtaylor/slate/commit/e7a996bc5087a35a7fafa7b7f21a87234d937f48) Thanks [@loocnguyn](https://github.com/loocnguyn)! - Fix `Editor.nodes` with `universal: true` when a matching node contains another matching node. It returned nothing if there was more text in the outer node after the inner one, even though every text was inside a match.

## 0.148.4

### Patch Changes

- [#6469](https://github.com/ianstormtaylor/slate/pull/6469) [`08705e4`](https://github.com/ianstormtaylor/slate/commit/08705e4ea4163adb6ddc8c1d18a3929cb07181d5) Thanks [@Bembaby](https://github.com/Bembaby)! - Fix `Transforms.mergeNodes` throwing "Cannot use 'in' operator to search for 'anchor' in null" when the selection ends in a void. Text after a selected inline void is now merged. When a block void at the end is removed there is nothing to merge, so only the selection is deleted, and an editor that would be left without children gets an empty block.

- [#6465](https://github.com/ianstormtaylor/slate/pull/6465) [`fe1959e`](https://github.com/ianstormtaylor/slate/commit/fe1959e91975a856b36d663696811ca8d44990df) Thanks [@DaniilPak](https://github.com/DaniilPak)! - Delete the whole selection in `Transforms.delete` and `Editor.insertBreak` when it starts at the beginning of a block and ends in a void, such as a mention. The text before the void, and the void itself, were left behind. `Editor.insertBreak` now also inserts the break when the selection ends in an inline void. When the selection ends in a block void, `Editor.insertBreak` now leaves the caret at the start of the selection instead of leaving the selection expanded.

- [#6466](https://github.com/ianstormtaylor/slate/pull/6466) [`f8cfad6`](https://github.com/ianstormtaylor/slate/commit/f8cfad6bd35c7dd83bc2a86b339e97983a75fa84) Thanks [@Ciastekbatak](https://github.com/Ciastekbatak)! - Render a text with many decorations faster, such as search highlights in a long paragraph or syntax tokens in a code block. Splitting the text into leaves no longer walks every leaf for each decoration.

- [#6467](https://github.com/ianstormtaylor/slate/pull/6467) [`6bbc226`](https://github.com/ianstormtaylor/slate/commit/6bbc2263560d636ad193e15b11782821936be5d9) Thanks [@Ciastekbatak](https://github.com/Ciastekbatak)! - Make large batches of inserts, removals, splits, merges and moves much faster, such as undoing the deletion of a whole document. The time spent tracking the changed nodes no longer grows with the square of the batch size.

- [#6470](https://github.com/ianstormtaylor/slate/pull/6470) [`7afd5e4`](https://github.com/ianstormtaylor/slate/commit/7afd5e4b34c095afe72888b56a61865ad1340261) Thanks [@chinmayajha](https://github.com/chinmayajha)! - Make operations on many nodes faster, such as adding a mark to a long selection or inserting nodes in a loop inside `Editor.withoutNormalizing`. Dirty paths that an operation does not move are no longer copied and indexed again.

- [#6462](https://github.com/ianstormtaylor/slate/pull/6462) [`0707fba`](https://github.com/ianstormtaylor/slate/commit/0707fba8f5401724ac1f9234a5586c4c7815f8e6) Thanks [@PaRth0566](https://github.com/PaRth0566)! - Keep an inline void at the end of a range when the range ends at the start of another inline, such as a selection from the start of a block over a mention up to a link. `Editor.unhangRange` moved the end back over the void, so deleting the selection left it in place.

- [#6468](https://github.com/ianstormtaylor/slate/pull/6468) [`5684153`](https://github.com/ianstormtaylor/slate/commit/5684153bd9f3dfdd5b1f049025b559c63a917f5e) Thanks [@Bembaby](https://github.com/Bembaby)! - Wrap the matches of each block on their own when `wrapNodes` gets an inline element and the path of a node that contains blocks, instead of throwing or nesting the wrappers. Without a `match`, the text and inlines of each block are wrapped, as with a range.

## 0.148.3

### Patch Changes

- [#6459](https://github.com/ianstormtaylor/slate/pull/6459) [`e95d8fc`](https://github.com/ianstormtaylor/slate/commit/e95d8fc85050b2e4b39e9fb694f2ff83dbf6a71b) Thanks [@mekkyz](https://github.com/mekkyz)! - Remove only the last code point when backspacing in Gujarati, Kannada, Lao and Sinhala, the same as in Thai, Hindi and Bengali.

- [#6457](https://github.com/ianstormtaylor/slate/pull/6457) [`1568bb4`](https://github.com/ianstormtaylor/slate/commit/1568bb47d65f3e553b16e2f49e655c874d3e2033) Thanks [@imharjot](https://github.com/imharjot)! - Delete the whole selection when it starts at the beginning of a block and ends in a void in a later block. The text before the void, and the void itself, were left behind.

- [#6461](https://github.com/ianstormtaylor/slate/pull/6461) [`4dd9f0d`](https://github.com/ianstormtaylor/slate/commit/4dd9f0d9f25a287d6b6c0a94e0895d3e7f860bc7) Thanks [@PaRth0566](https://github.com/PaRth0566)! - Keep an empty block when the selection covers every node in the editor and all of them are removed, such as a selection from one image to another. Deleting the selection or inserting a break left an editor with no children, and inserting nodes threw "Cannot get the start point in the node at path [] because it has no start text node". A normalizer that adds a block to an empty editor no longer runs in these cases, because the editor is not empty.

- [#6460](https://github.com/ianstormtaylor/slate/pull/6460) [`0436023`](https://github.com/ianstormtaylor/slate/commit/0436023731f9d4ec556fa9c79ac9daf0d2c05d70) Thanks [@inj-src](https://github.com/inj-src)! - Move the selection out of a removed node without scanning the document from the start, so undoing a large paste no longer takes quadratic time.

- [#6463](https://github.com/ianstormtaylor/slate/pull/6463) [`5d2f18b`](https://github.com/ianstormtaylor/slate/commit/5d2f18b331cd8da3af46a0be21c63e47dba133dc) Thanks [@RitheshKumar26](https://github.com/RitheshKumar26)! - Leave a block unchanged when an expanded selection only touches its edge and `wrapNodes` wraps an inline with `split: true`.

## 0.148.2

### Patch Changes

- [#6444](https://github.com/ianstormtaylor/slate/pull/6444) [`e6b454a`](https://github.com/ianstormtaylor/slate/commit/e6b454a78417d5055a8cd63e12637301b65727d2) Thanks [@dylans](https://github.com/dylans)! - Fix a stack overflow in word movement and deletion over long runs of apostrophes or other characters that can be part of a word. Word results are unchanged.

- [#6445](https://github.com/ianstormtaylor/slate/pull/6445) [`2588931`](https://github.com/ianstormtaylor/slate/commit/25889310657a11cb9f7fc6c03a90d5bcc63b1f9a) Thanks [@inj-src](https://github.com/inj-src)! - Remove the emptied container after `Transforms.mergeNodes` moves out a block that has several children, such as a list item with an inline link. Deleting or pressing Backspace across the boundary no longer leaves an empty list or quote behind, and `insertBreak` no longer throws "Cannot get the end point in the node at path []" when the selection ends inside an inline void in that block.

## 0.148.1

### Patch Changes

- [#6423](https://github.com/ianstormtaylor/slate/pull/6423) [`87e5398`](https://github.com/ianstormtaylor/slate/commit/87e5398e356441eba9ea0a9a267ca67308c6e971) Thanks [@advance-hub](https://github.com/advance-hub)! - Keep the remaining characters at the deletion point when backspacing over a Thai or Indic grapheme at an explicit location, even when another range is selected. Count Unicode code points so backspacing across a neighboring emoji does not split a surrogate pair.

- [#6447](https://github.com/ianstormtaylor/slate/pull/6447) [`31e53d5`](https://github.com/ianstormtaylor/slate/commit/31e53d5ca923afd7a6c6a0c4e4c682cd0daa71e3) Thanks [@Bembaby](https://github.com/Bembaby)! - Keep decomposed Kirat Rai vowel signs together when moving or deleting by character.

- [#6426](https://github.com/ianstormtaylor/slate/pull/6426) [`39d922b`](https://github.com/ianstormtaylor/slate/commit/39d922be6f7cb86041cd982f456cd1a98bacdfad) Thanks [@advance-hub](https://github.com/advance-hub)! - Merge the current node with the previous match even when the caret is inside a block or other siblings separate the two matches. Intervening nodes keep their content and properties.

- [#6422](https://github.com/ianstormtaylor/slate/pull/6422) [`aed636b`](https://github.com/ianstormtaylor/slate/commit/aed636b434937701c2fa89399262a3c909247461) Thanks [@advance-hub](https://github.com/advance-hub)! - Keep a valid insertion point when typing or pasting over a range whose two endpoints are removed with read-only elements.

  When Slate needs a new block at the insertion point, it creates an empty block with no properties other than `children`. Editors that require a block `type` or other fields should supply them in `normalizeNode`.

## 0.148.0

### Minor Changes

- [#6397](https://github.com/ianstormtaylor/slate/pull/6397) [`6973170`](https://github.com/ianstormtaylor/slate/commit/6973170c0adbe00c15fdabae835eeeb0b5579c6b) Thanks [@advance-hub](https://github.com/advance-hub)! - Add an optional `shouldPreserve` predicate to `insertFragment` so callers can keep selected block containers, such as tables, intact while still merging lists. The default paste behavior is unchanged.

- [#6425](https://github.com/ianstormtaylor/slate/pull/6425) [`f18b0ed`](https://github.com/ianstormtaylor/slate/commit/f18b0eddfa7c87127d2e6babff752560a52c2491) Thanks [@advance-hub](https://github.com/advance-hub)! - The `blockEntry` passed to `insertFragment`'s `filter` now reflects the destination block before the selection is replaced. If the filter rejects the entire fragment, the document, selection and history stay unchanged.

### Patch Changes

- [#6433](https://github.com/ianstormtaylor/slate/pull/6433) [`0f498d0`](https://github.com/ianstormtaylor/slate/commit/0f498d0582dc309ec87b54ffc1b6fa1ea1f6f8c0) Thanks [@advance-hub](https://github.com/advance-hub)! - With `voids: true`, point deletions now count text inside voids and read-only elements, including when the caret is next to them. Deleting across a block void boundary can merge the adjacent blocks.

- [#6429](https://github.com/ianstormtaylor/slate/pull/6429) [`796a233`](https://github.com/ianstormtaylor/slate/commit/796a233605c8c0b8fe7d13560b205f1d683db098) Thanks [@advance-hub](https://github.com/advance-hub)! - Skip empty node updates when removing missing properties so clearing an absent property or mark preserves redo history.

- [#6434](https://github.com/ianstormtaylor/slate/pull/6434) [`cf1ccf3`](https://github.com/ianstormtaylor/slate/commit/cf1ccf3b4b3d84f259175c870dd26478a25be89a) Thanks [@advance-hub](https://github.com/advance-hub)! - Keep an empty block next to a void when deleting it would cross an `isIsolated` boundary.

- [#6420](https://github.com/ianstormtaylor/slate/pull/6420) [`c318d8f`](https://github.com/ianstormtaylor/slate/commit/c318d8f211253817be74b770627b047585f92aad) Thanks [@advance-hub](https://github.com/advance-hub)! - Release temporary path and point refs when inserting, replacing or deleting content throws. Repeated failed edits no longer leave those refs tracking subsequent changes.

- [#6424](https://github.com/ianstormtaylor/slate/pull/6424) [`c274432`](https://github.com/ianstormtaylor/slate/commit/c27443233f0ee1d5405ece02b464a015900cdd76) Thanks [@advance-hub](https://github.com/advance-hub)! - Honor `voids` and `hanging` when `insertNodes` deletes the range being replaced. Editing inside a void with `voids: true` no longer removes the entire element.

- [#6427](https://github.com/ianstormtaylor/slate/pull/6427) [`4045d37`](https://github.com/ianstormtaylor/slate/commit/4045d37f8a6c6673d74ff7beb98c00c989cb5bd9) Thanks [@advance-hub](https://github.com/advance-hub)! - Count the boundary after skipping non-selectable elements only once when iterating positions, moving the selection or deleting multiple characters.

- [#6419](https://github.com/ianstormtaylor/slate/pull/6419) [`08f7051`](https://github.com/ianstormtaylor/slate/commit/08f70518089ebadb9e9219d4fb8a75902a8a3905) Thanks [@advance-hub](https://github.com/advance-hub)! - Keep location refs and pending normalization paths unchanged when Slate rejects an operation, such as a move past the end of its destination.

- [#6403](https://github.com/ianstormtaylor/slate/pull/6403) [`5719c85`](https://github.com/ianstormtaylor/slate/commit/5719c85ce2948ce950ae91db95fc20f169c05154) Thanks [@RafuCyberSec](https://github.com/RafuCyberSec)! - `Transforms.moveNodes` with a destination at the parent's length now moves the node to the end instead of leaving the selection pointing at a path that does not exist. A `move_node` operation with a destination past the end of its parent, or inside a missing node, now throws before the node is removed.

- [#6407](https://github.com/ianstormtaylor/slate/pull/6407) [`edfd03d`](https://github.com/ianstormtaylor/slate/commit/edfd03d55fe8c98722dc6decd5aad9f4c4dc618a) Thanks [@ZainnQureshii](https://github.com/ZainnQureshii)! - Keep custom properties on ranges and points in `Range.transform` and `Point.transform`, so a `RangeRef` or `PointRef` holding extra properties keeps them after an operation.

- [#6428](https://github.com/ianstormtaylor/slate/pull/6428) [`fbe480b`](https://github.com/ianstormtaylor/slate/commit/fbe480bb0f7773df29e46a3a736568859df3c1fe) Thanks [@advance-hub](https://github.com/advance-hub)! - Preserve the direction of a backward selection when removing a hanging end, so formatting keeps the focus at the start of the selection.

- [#6432](https://github.com/ianstormtaylor/slate/pull/6432) [`855166f`](https://github.com/ianstormtaylor/slate/commit/855166f4410df8bf9e3016685db5d1e0bf9bd54b) Thanks [@advance-hub](https://github.com/advance-hub)! - Keep inline elements that only touch the edge of an expanded selection when calling `unwrapNodes` with `split: true`.

## 0.147.11

### Patch Changes

- [#6405](https://github.com/ianstormtaylor/slate/pull/6405) [`072dc68`](https://github.com/ianstormtaylor/slate/commit/072dc68b4fdd1bfae74784dce0cc6b1c109a9fcf) Thanks [@advance-hub](https://github.com/advance-hub)! - Release temporary path references when matching or applying a move in `Transforms.moveNodes` throws.

## 0.147.8

### Patch Changes

- [#6384](https://github.com/ianstormtaylor/slate/pull/6384) [`380edaa`](https://github.com/ianstormtaylor/slate/commit/380edaadbe6b706835ef0fea51ba3f5221214303) Thanks [@itisrmk](https://github.com/itisrmk)! - Fix `isDeepEqual` treating an array and an object with the same entries (such as `[]` and `{}`) as equal, which made `Transforms.setChildren` skip the property change and normalization merge text nodes whose properties differed.

- [#6386](https://github.com/ianstormtaylor/slate/pull/6386) [`273525f`](https://github.com/ianstormtaylor/slate/commit/273525f1a32781e12dd9ba50de6125d1f0b4305c) Thanks [@farisbasha](https://github.com/farisbasha)! - Moving or deleting by character now treats CR LF as one character and always breaks around other line breaks and control characters (UAX #29 GB3, GB4 and GB5), so deleting backward after `\r\n` removes both, and a combining mark after a newline is no longer deleted together with it.

## 0.147.7

### Patch Changes

- [#6381](https://github.com/ianstormtaylor/slate/pull/6381) [`b7132c1`](https://github.com/ianstormtaylor/slate/commit/b7132c160e84e3135d51adec4621d6c8a099b1c8) Thanks [@adityajai119](https://github.com/adityajai119)! - Fix `isDeepEqual` treating keys that only exist on `Object.prototype` (such as `constructor`) as present on the first object.

- [#6382](https://github.com/ianstormtaylor/slate/pull/6382) [`5a2bf1e`](https://github.com/ianstormtaylor/slate/commit/5a2bf1e36bd3ad3a94ac41cf48b4d1e250ddb551) Thanks [@adityajai119](https://github.com/adityajai119)! - Fix `Range.includes` returning `false` when the target range fully surrounds the range

- [#6374](https://github.com/ianstormtaylor/slate/pull/6374) [`86a1820`](https://github.com/ianstormtaylor/slate/commit/86a18205015be8dd469c865228eb4aa1ece24e23) Thanks [@NotAFlightRisk](https://github.com/NotAFlightRisk)! - `Range.surrounds` now returns `true` for a backward target inside the range, such as a selection made from right to left.

## 0.147.4

### Patch Changes

- [#6351](https://github.com/ianstormtaylor/slate/pull/6351) [`18de0a4`](https://github.com/ianstormtaylor/slate/commit/18de0a4bca9f6cc2b59554f4aa84ef10a2eecc70) Thanks [@dylans](https://github.com/dylans)! - `editor.insertText` with an explicit `at` now inserts there when the editor has no selection, and no longer applies or clears pending `editor.marks`, which belong to the selection.

- [#6349](https://github.com/ianstormtaylor/slate/pull/6349) [`5939eb4`](https://github.com/ianstormtaylor/slate/commit/5939eb443a99e65229a70b317f03d5ba88fb8ae3) Thanks [@Marve10s](https://github.com/Marve10s)! - Forward options from `Editor.insertText` and `Editor.insertNode` to the corresponding editor methods. Explicit insertion locations and other supported options now take effect instead of being silently ignored.

## 0.146.0

### Minor Changes

- [#6332](https://github.com/ianstormtaylor/slate/pull/6332) [`4e73172`](https://github.com/ianstormtaylor/slate/commit/4e7317263b4e70fabbc408bd687537e092729a4d) Thanks [@dylans](https://github.com/dylans)! - Add `Node.findPath(root, node)`, which finds a node's path by walking the tree and returns `undefined` if the node isn't there. It doesn't depend on rendering, so it works without slate-react, for example on a server. `DOMEditor.findPath` uses it as its fallback when the rendered node maps are stale.

### Patch Changes

- [#6331](https://github.com/ianstormtaylor/slate/pull/6331) [`cfd8049`](https://github.com/ianstormtaylor/slate/commit/cfd804918bd1eebe566349c68b45d94fe2821a81) Thanks [@dylans](https://github.com/dylans)! - Batches inside `Editor.withoutNormalizing` spend less time on dirty path bookkeeping. An operation that can't map two dirty paths onto one, which is every path-changing operation except `merge_node`, no longer rebuilds the dirty path key set. 5,000 splits of one block in a batch go from about 7.9 s to 3.7 s. The dirty paths and their order are unchanged.

## 0.144.0

### Minor Changes

- [#6314](https://github.com/ianstormtaylor/slate/pull/6314) [`64b036b`](https://github.com/ianstormtaylor/slate/commit/64b036b10d2b75017ba6562db868e7b0bcb0cdef) Thanks [@dylans](https://github.com/dylans)! - Add `Transforms.setChildren(editor, children)` and the overridable `editor.setChildren` method, which apply an outside document through Slate operations instead of replacing `editor.children`. Unchanged nodes are kept, matched by identity or deep equality; shared nodes move with `move_node`; and text changes become `insert_text`/`remove_text`, so the selection, refs and history stay valid.

  `withHistory` records each `setChildren` call as one undo step, separate from typing before and after it.

  `BaseEditor` now requires `setChildren`. `createEditor` supplies it, but editors built by hand and test mocks must add it.

### Patch Changes

- [#6320](https://github.com/ianstormtaylor/slate/pull/6320) [`a21292f`](https://github.com/ianstormtaylor/slate/commit/a21292f93f8f3c1e7a6318687d932c66cb5563f7) Thanks [@Marve10s](https://github.com/Marve10s)! - Fix `Editor.positions` and `Transforms.move` returning points inside consecutive non-selectable elements, or inside a non-selectable first child of a void or read-only element. Deleting beside two non-selectable blocks, or beside a read-only block whose content is all non-selectable, now removes them instead of merging their text.

## 0.143.0

### Minor Changes

- [#6321](https://github.com/ianstormtaylor/slate/pull/6321) [`9ed1e7d`](https://github.com/ianstormtaylor/slate/commit/9ed1e7da9f78345d190afafb2d0b899247d923f4) Thanks [@dylans](https://github.com/dylans)! - Add `editor.getSplitProperties(node, path)` to choose the properties copied to the new right-hand node by `Transforms.splitNodes`. The default remains `Node.extractProps(node)`. Applications can omit or replace IDs while preserving text marks for Enter, fragment insertion and partial-range transforms.

  `BaseEditor` now requires `getSplitProperties`; `createEditor` supplies it. Structural editor implementations and mocks must add the method.

## 0.142.1

### Patch Changes

- [#6318](https://github.com/ianstormtaylor/slate/pull/6318) [`f48edfa`](https://github.com/ianstormtaylor/slate/commit/f48edfa3bdd99cf038431afb5e68eca8ffab2323) Thanks [@dylans](https://github.com/dylans)! - Fix insertions at a collapsed selection that isn't in a text node, such as one pointing at an inline element in an unnormalized document, throwing `Cannot get the leaf node`. The opt-in edge affinity now leaves those points to the transform, as before 0.141.

## 0.142.0

### Minor Changes

- [#6316](https://github.com/ianstormtaylor/slate/pull/6316) [`342facf`](https://github.com/ianstormtaylor/slate/commit/342facf51d75762e4d15d8f0776c3b4a04aef284) Thanks [@dylans](https://github.com/dylans)! - `createEditor` takes an optional type parameter. `createEditor()` still returns `Editor`; `createEditor<BaseEditor>()` returns a plain `BaseEditor`, so a plugin chain is type-checked against the plugins actually applied rather than the fully extended `CustomTypes` editor.

## 0.141.0

### Minor Changes

- [#6311](https://github.com/ianstormtaylor/slate/pull/6311) [`a1852f8`](https://github.com/ianstormtaylor/slate/commit/a1852f8a635457dc8db06cb2a4ec277a4b7a0366) Thanks [@dylans](https://github.com/dylans)! - Add opt-in `inlineEdgeAffinity` and `leafEdgeAffinity` editor hooks and `Editor.insertionPoint` for consistent insertion at inline and mark boundaries. Implicit text, fragment and inline-node insertion at collapsed carets follows the configured rules, and `Editor.marks` reports the receiving leaf’s marks. Both hooks default to `null`, preserving existing behavior.

  `BaseEditor` now requires the two affinity hooks and the `insertionPoint` query. Editors created through `createEditor` receive them automatically; structurally constructed editors and editor mocks must supply them. Slate React disables native insertion when affinity changes the receiving point, while retaining compatibility with older supported Slate peers that lack the helper.

  Committed Android typing that changes receiving leaves uses the existing action reconciliation path, so a native mutation does not remain rendered in the old leaf. Active composition retains its existing diff path.

- [#6310](https://github.com/ianstormtaylor/slate/pull/6310) [`407a066`](https://github.com/ianstormtaylor/slate/commit/407a0666fa60984e0912908e3c4d366329e2169b) Thanks [@dylans](https://github.com/dylans)! - Add a `filter` option to `insertFragment`. It is called for each node in the fragment with the destination block entry and returns `false` to skip that node.

### Patch Changes

- [#5937](https://github.com/ianstormtaylor/slate/pull/5937) [`428fd70`](https://github.com/ianstormtaylor/slate/commit/428fd70d0fb81ee86be8774012f5dd165db51b88) Thanks [@kinaluo](https://github.com/kinaluo)! - `insertFragment` now splits the block when block-level nodes such as a void image are pasted mid-block, so they land between the two halves instead of above the block, and the cursor moves to the start of the second half. Dropping a dragged block void onto the middle of a paragraph splits it the same way. Schemas that don't allow blocks inside a structure (for example a list item's text wrapper) should override `insertFragment` to move those nodes elsewhere before calling the original.

## 0.140.0

### Patch Changes

- [#6304](https://github.com/ianstormtaylor/slate/pull/6304) [`cbc9586`](https://github.com/ianstormtaylor/slate/commit/cbc958693139396c84331e0f99baa648a77a16e4) Thanks [@dylans](https://github.com/dylans)! - Insert the empty text required by normalization when fragment replacement leaves an insertion point at a block-leading or trailing inline. Resolve the adjacent text within the block so insertion stays there and works before emptied containers normalize.

  An invalid `mergeNodes` call combining block children with text or inline children now throws with both node paths instead of allowing normalization to discard content. Empty children, text-node merges and the previous-node removal policy keep their existing behavior.

## 0.139.0

### Minor Changes

- [#6300](https://github.com/ianstormtaylor/slate/pull/6300) [`c348692`](https://github.com/ianstormtaylor/slate/commit/c348692e8c623a343fece865519171e75e814d2e) Thanks [@dylans](https://github.com/dylans)! - Add Editor.withRemoteChanges and Editor.isRemoteChange. Bindings can opt into inward affinity for expanded selections while applying remote operations, keeping text inserted at selection edges outside the selected content. Collapsed carets and local editing retain their existing behavior.

### Patch Changes

- [#6301](https://github.com/ianstormtaylor/slate/pull/6301) [`9ac0e7f`](https://github.com/ianstormtaylor/slate/commit/9ac0e7f357b44c5f4ee9dc70ac7200b7f4089c77) Thanks [@dylans](https://github.com/dylans)! - Honor `voids: true` when deleting an expanded target before inserting a fragment, and insert at the surviving start point when the range ends inside an inline element. Include text boundaries after inline voids in position traversal, and restart word segmentation there so `Editor.positions` agrees with `Editor.before` and `Editor.after`.

## 0.138.2

### Patch Changes

- [#6288](https://github.com/ianstormtaylor/slate/pull/6288) [`919cc72`](https://github.com/ianstormtaylor/slate/commit/919cc722d70a3ad5e83f9a59b78569140ed0b186) Thanks [@dylans](https://github.com/dylans)! - Restore the faster `Text.equals` comparison for `loose: true` without `ignore`. 0.138.0 routed every loose comparison through a generic property filter, which made loose comparisons, used when normalization merges adjacent text nodes, about 1.8x slower.

## 0.138.1

### Patch Changes

- [#6287](https://github.com/ianstormtaylor/slate/pull/6287) [`b0462a1`](https://github.com/ianstormtaylor/slate/commit/b0462a1505f7e6025419e8ffbe1f9ce7da0c9800) Thanks [@dylans](https://github.com/dylans)! - Limit whole-block deletion of a hanging selection, and native triple-click selections, to top-level blocks. Nested blocks such as table cells and list items keep the previous behavior, so cutting or dragging across cells in editors without `editor.isIsolated` no longer removes cells. After undoing a whole-block deletion, the default `scrollSelectionIntoView` scrolls to the restored text instead of the start of the following block.

- [#6286](https://github.com/ianstormtaylor/slate/pull/6286) [`4744a82`](https://github.com/ianstormtaylor/slate/commit/4744a824659b3adce0f2050edeb7af5e2d0c2257) Thanks [@dylans](https://github.com/dylans)! - Fix `insertText` leaving the selection past the end of the text when an `apply` override changes the inserted text. By default the selection follows the operation again, as before 0.138.0, and `select: true` selects the end of the text that was actually applied.

## 0.138.0

### Minor Changes

- [#6278](https://github.com/ianstormtaylor/slate/pull/6278) [`1b70b23`](https://github.com/ianstormtaylor/slate/commit/1b70b231f41395f239b89c2a9ded1dd659be7d7b) Thanks [@dylans](https://github.com/dylans)! - Add `isWordCharacter` to `Editor.before`, `Editor.after` and `Editor.positions` options for custom boundaries with `unit: 'word'`, matching the callback supported by `Editor.word`.

- [#6282](https://github.com/ianstormtaylor/slate/pull/6282) [`f64a47f`](https://github.com/ianstormtaylor/slate/commit/f64a47f90911284b6f5f405344c0cdd135bb92b9) Thanks [@dylans](https://github.com/dylans)! - `Editor.deleteFragment` removes wholly selected sibling blocks when the selection starts at the start of a block and ends at the start of a later sibling, instead of emptying them. Ranges inside `editor.isIsolated` elements keep the previous behavior.

- [#6281](https://github.com/ianstormtaylor/slate/pull/6281) [`261fa43`](https://github.com/ianstormtaylor/slate/commit/261fa43f013a6b4072655e04628839b2fad78f3a) Thanks [@dylans](https://github.com/dylans)! - Support `select` on `insertText`, `insertFragment`, `splitNodes`, `moveNodes` and `liftNodes`, complementing `insertNodes`. An explicit `select: true` moves the caret to the result even with an explicit `at`. Insertion and splitting select by default when `at` is omitted; moving retains its existing selection-following behavior by default. `select: false` prevents explicit reselection while operations still transform the existing selection.

  `insertText` preserves a null selection by default; use `select: true` to create a caret after inserting into an unfocused document.

- [#6277](https://github.com/ianstormtaylor/slate/pull/6277) [`3d13180`](https://github.com/ianstormtaylor/slate/commit/3d13180115347d7b5173d4d685b527fd5a961424) Thanks [@dylans](https://github.com/dylans)! - Add `ignore` to `Text.equals` options to exclude selected top-level properties from comparison, independently of the existing `loose` option.

## 0.137.0

### Minor Changes

- [#6272](https://github.com/ianstormtaylor/slate/pull/6272) [`4235516`](https://github.com/ianstormtaylor/slate/commit/4235516b3af1c76b35625050408a275d14fb633e) Thanks [@dylans](https://github.com/dylans)! - `Transforms.setNodes` and `editor.setNodes` accept a function `(node, path) => props` to compute properties per matched node. `editor.setNodes` now also accepts the `replace` option in its type.

## 0.136.0

### Minor Changes

- [#6268](https://github.com/ianstormtaylor/slate/pull/6268) [`1e9e7e1`](https://github.com/ianstormtaylor/slate/commit/1e9e7e1bc1b970af5201c28319145e628981795c) Thanks [@dylans](https://github.com/dylans)! - Add `Editor.word`, which returns the range of the word around a point within its block. Words can cross mark changes and inline links but stop at voids, and `isWordCharacter` lets you define your own word characters. `ReactEditor.getWord` also includes text an input method is still composing.

  The `'word'` unit (word deletion, word movement, and `Editor.before`/`after`/`positions`) now uses `Intl.Segmenter`, where available, to split runs of word characters. Chinese, Japanese and Thai text without spaces now deletes and moves one word at a time instead of a whole phrase. Text with spaces between words is unaffected.

## 0.135.0

### Minor Changes

- [#6269](https://github.com/ianstormtaylor/slate/pull/6269) [`c526ecd`](https://github.com/ianstormtaylor/slate/commit/c526ecd457b85d68692cbc876c91404aa7c2db55) Thanks [@dylans](https://github.com/dylans)! - Add `editor.isIsolated(element)` for elements such as table cells whose content must not flow across their edges. Backspace, Delete and range deletion don't merge across an isolated element's edge, and `insertBreak` doesn't split one.

- [#6267](https://github.com/ianstormtaylor/slate/pull/6267) [`193cd35`](https://github.com/ianstormtaylor/slate/commit/193cd359e76bdc505a5934d2aedd68557c9b8ecc) Thanks [@dylans](https://github.com/dylans)! - Add a `replace` option to `Transforms.setNodes` that removes every property not in `props`, in the same operation, so changing a node's type doesn't carry over properties from the old type. Undo restores them.

## 0.134.1

### Patch Changes

- [#6258](https://github.com/ianstormtaylor/slate/pull/6258) [`d5b2fbd`](https://github.com/ianstormtaylor/slate/commit/d5b2fbd949d9ae5aaf764a1fd01fe72e9e0da425) Thanks [@nabbydude](https://github.com/nabbydude)! - Speed up tree-altering operations by using faster array functions when copying and replacing children.

## 0.134.0

### Minor Changes

- [#6256](https://github.com/ianstormtaylor/slate/pull/6256) [`f5b29a0`](https://github.com/ianstormtaylor/slate/commit/f5b29a0e28850a9b6160df28b8fdc38e6401d06d) Thanks [@dylans](https://github.com/dylans)! - Add Editor.hasRange to core and have DOMEditor.hasRange and ReactEditor.hasRange use it, falling back to the path check with older slate versions.

- [#6259](https://github.com/ianstormtaylor/slate/pull/6259) [`1691cc0`](https://github.com/ianstormtaylor/slate/commit/1691cc0cb1e32b31fecb183b19ab8c9b9161f07f) Thanks [@dylans](https://github.com/dylans)! - Support Symbol.dispose on path, point and range refs so using declarations can release tracked locations automatically. TypeScript consumers now need TypeScript 5.2 or later with `esnext.disposable` in `lib`, or `skipLibCheck`.

- [#6254](https://github.com/ianstormtaylor/slate/pull/6254) [`ff18f28`](https://github.com/ianstormtaylor/slate/commit/ff18f284ecdb54ae30add72dc17bf8cb1a0d973c) Thanks [@dylans](https://github.com/dylans)! - Add a height option to Transforms.liftNodes to lift matched nodes through multiple ancestors.

### Patch Changes

- [#6252](https://github.com/ianstormtaylor/slate/pull/6252) [`2c83cc2`](https://github.com/ianstormtaylor/slate/commit/2c83cc2c82c3c9f903deae98cd00288aac7c8318) Thanks [@dylans](https://github.com/dylans)! - Include the next dirty path in normalization loop errors to help locate the normalizeNode logic that keeps a node invalid.

- [#6244](https://github.com/ianstormtaylor/slate/pull/6244) [`acccce1`](https://github.com/ianstormtaylor/slate/commit/acccce1b10f39432086303ba1f7178f055103c51) Thanks [@dylans](https://github.com/dylans)! - Respect partial inline selections when unwrapping nodes with `split: true`, preserving unselected portions of the inline.

## 0.133.7

### Patch Changes

- [#6230](https://github.com/ianstormtaylor/slate/pull/6230) [`30f0a23`](https://github.com/ianstormtaylor/slate/commit/30f0a23584a7a28976baf907b72c3d4b96644c80) Thanks [@dylans](https://github.com/dylans)! - Keep unselected text outside an inline wrapper when `wrapNodes` splits a selection across an existing inline boundary.

## 0.133.3

### Patch Changes

- [#6213](https://github.com/ianstormtaylor/slate/pull/6213) [`e2c702c`](https://github.com/ianstormtaylor/slate/commit/e2c702c84a6a95ce5b22883a6625932186e236cf) Thanks [@dylans](https://github.com/dylans)! - Preserve selection endpoints at the end of the document when inserting fragments so pasting over select-all removes trailing voids and empty paragraphs.

## 0.133.1

### Patch Changes

- [#6204](https://github.com/ianstormtaylor/slate/pull/6204) [`94b1fcd`](https://github.com/ianstormtaylor/slate/commit/94b1fcd899dbb1db75c499e44180807306ab8b99) Thanks [@dylans](https://github.com/dylans)! - Keep a valid insertion point when replacing a selection whose end node is removed: a void node for insertNodes or a read-only node for insertFragment.

## 0.132.0

### Minor Changes

- [#6187](https://github.com/ianstormtaylor/slate/pull/6187) [`d8cdecd`](https://github.com/ianstormtaylor/slate/commit/d8cdecd97d866321a1c83bc4ad36161501b0a818) Thanks [@dylans](https://github.com/dylans)! - Add `Range.direction(range)`, which returns `'forward'`, `'backward'` or `'collapsed'`. `Range.isForward` and `Range.isBackward` are unchanged; a collapsed range still counts as forward, which is now documented.

### Patch Changes

- [#6137](https://github.com/ianstormtaylor/slate/pull/6137) [`63134d0`](https://github.com/ianstormtaylor/slate/commit/63134d044fe784ee8b10bf56c9e1ed8708221d51) Thanks [@cpruijsen](https://github.com/cpruijsen)! - Fix the `PropsMerge` type for `Transforms.setNodes` so the `merge` option can return scalar property values, not just objects.

## 0.131.0

### Minor Changes

- [#6173](https://github.com/ianstormtaylor/slate/pull/6173) [`7850c31`](https://github.com/ianstormtaylor/slate/commit/7850c312a65c3557687605529e148223e3fae8ac) Thanks [@dylans](https://github.com/dylans)! - `Transforms.wrapNodes` and `Transforms.unwrapNodes` now unhang a range by default and accept `hanging`, like `setNodes`, `insertNodes`, `mergeNodes` and `removeNodes`. A selection that ends at the start of the next block no longer wraps or unwraps that block. Pass `hanging: true` to keep the old behavior.

### Patch Changes

- [#6177](https://github.com/ianstormtaylor/slate/pull/6177) [`fdc3dac`](https://github.com/ianstormtaylor/slate/commit/fdc3dacd3dc8d269237d6d2002f0dd2c8e7c314e) Thanks [@dylans](https://github.com/dylans)! - Only refill an emptied editor when a delete runs at the selection. In 0.130, `Transforms.delete(editor, { at: path })` also inserted an untyped empty block when it removed the last node, which left an extra block behind in code that deletes every block and then inserts new content. Programmatic deletes with an explicit `at` now act like `removeNodes` again.

- [#6176](https://github.com/ianstormtaylor/slate/pull/6176) [`22cf872`](https://github.com/ianstormtaylor/slate/commit/22cf8729384cb0085ceb0448c2dc1c29196dc07d) Thanks [@dylans](https://github.com/dylans)! - Fix `insertFragment` into an editor whose only block is empty, which left an extra untyped empty block before the inserted content (a regression in 0.130).

- [#6181](https://github.com/ianstormtaylor/slate/pull/6181) [`ec75af0`](https://github.com/ianstormtaylor/slate/commit/ec75af0f56be3046179af7723e8b187eb3d42235) Thanks [@dylans](https://github.com/dylans)! - Backspace at the start of a block that follows a list or table no longer pulls that block into the list or table. An empty previous block is now only removed in place of the merge when it's a sibling; otherwise the block merges into it as usual.

## 0.130.1

### Patch Changes

- [#6165](https://github.com/ianstormtaylor/slate/pull/6165) [`4a96e69`](https://github.com/ianstormtaylor/slate/commit/4a96e690d43e2443a23c5ecbf8e57860bb088b53) Thanks [@dylans](https://github.com/dylans)! - Make `Node.fragment` only walk the top-level blocks the range covers, so copying or cutting in a large document no longer takes time proportional to the whole document.

## 0.130.0

### Minor Changes

- [#6158](https://github.com/ianstormtaylor/slate/pull/6158) [`c760f06`](https://github.com/ianstormtaylor/slate/commit/c760f06381181e30e39816abdef8fcd6fc1efd84) Thanks [@dylans](https://github.com/dylans)! - Deleting the only node in the editor, such as a lone image, now leaves an empty block instead of an editor with no children. An empty editor had no start point, so focusing or typing threw "Cannot get the start point in the node at path [] because it has no start text node".

## 0.129.0

### Minor Changes

- [#6141](https://github.com/ianstormtaylor/slate/pull/6141) [`1604e5f`](https://github.com/ianstormtaylor/slate/commit/1604e5feee47145c2949da00791e614866f60563) Thanks [@dylans](https://github.com/dylans)! - Deleting a character or word from an empty block next to a block void now removes the empty block and selects the void, instead of deleting the void. This matches native editors. The previous behaviour deleted the image when pressing Backspace in an empty paragraph after it.

### Patch Changes

- [#6132](https://github.com/ianstormtaylor/slate/pull/6132) [`ff63fad`](https://github.com/ianstormtaylor/slate/commit/ff63fadcb0ff0fb641448ca1675c532374f650fd) Thanks [@dylans](https://github.com/dylans)! - Deleting a single character next to, or inside, an empty non-void inline now removes the inline, instead of skipping over it and deleting the character on its other side.

## 0.128.0

### Patch Changes

- [#6115](https://github.com/ianstormtaylor/slate/pull/6115) [`52f05bf8`](https://github.com/ianstormtaylor/slate/commit/52f05bf8b614407423fab40525862f044c51884b) Thanks [@giaBaoJS](https://github.com/giaBaoJS)! - - When deleting a void element backward from a cursor inside it, place the cursor before the removed void instead of moving it into the following node

  - In Chrome and Safari, pressing Delete on a selected void now deletes forward instead of backward

- [#6003](https://github.com/ianstormtaylor/slate/pull/6003) [`50cdf5e9`](https://github.com/ianstormtaylor/slate/commit/50cdf5e940ed474c8b57acceecde9d47c66dfaa0) Thanks [@nabbydude](https://github.com/nabbydude)! - Changed type signature of `Editor#setSelection` to allow non-Range properties of Selections (functionality unchanged)

## 0.126.2

### Patch Changes

- [#6092](https://github.com/ianstormtaylor/slate/pull/6092) [`4231105d`](https://github.com/ianstormtaylor/slate/commit/4231105dbe7cab405406eabd23cf40261e56b9fc) Thanks [@12joan](https://github.com/12joan)! - Deeply compare nested data structures inside array properties on nodes for the purpose of merging identical text nodes. Previously, items in array properties were shallowly compared using `===`.

## 0.126.1

### Patch Changes

- [#6083](https://github.com/ianstormtaylor/slate/pull/6083) [`ad3eaee5`](https://github.com/ianstormtaylor/slate/commit/ad3eaee5c02360a024cb2af0ae2b3c1313bf9655) Thanks [@12joan](https://github.com/12joan)! - Broaden the types of `Transforms.setNodes` and `editor.setNodes` to allow setting optional node properties to null (which has the effect of unsetting them).

## 0.126.0

### Patch Changes

- [#6074](https://github.com/ianstormtaylor/slate/pull/6074) [`c5ea32ea`](https://github.com/ianstormtaylor/slate/commit/c5ea32eac49d8730be10fd4f8208d01e1cbced80) Thanks [@greymoth-jp](https://github.com/greymoth-jp)! - Treat Indic conjunct clusters as a single grapheme in `getCharacterDistance`, implementing Unicode UAX #29 rule GB9c. Character-by-character cursor movement (`Editor.positions` with `unit: 'character'`, and the `Editor.before` / `Editor.after` it powers) over scripts such as Devanagari and Bengali no longer stops inside a `Consonant + virama + Consonant` conjunct.

## 0.124.1

### Patch Changes

- [#6040](https://github.com/ianstormtaylor/slate/pull/6040) [`20a1a937`](https://github.com/ianstormtaylor/slate/commit/20a1a9371538dda1911d533e0f02b1655ffffa12) Thanks [@12joan](https://github.com/12joan)! - - Harden property accessors against untrusted keys
  - Fix incorrect argument types for the `compare` and `merge` options of `Transforms.setNodes`

## 0.124.0

### Minor Changes

- [#6006](https://github.com/ianstormtaylor/slate/pull/6006) [`72e4f025`](https://github.com/ianstormtaylor/slate/commit/72e4f025761ea7670d4944c0f25fc6da97f1e5f5) Thanks [@skorenb](https://github.com/skorenb)! - Added `force` property to `normalizeNode` passed from `normalize` method

### Patch Changes

- [#6018](https://github.com/ianstormtaylor/slate/pull/6018) [`91321bdc`](https://github.com/ianstormtaylor/slate/commit/91321bdcd2c6c0baef010bbcde3079e11841e69f) Thanks [@12joan](https://github.com/12joan)! - Do not allow paths to contain strings when getting nodes

- [#6024](https://github.com/ianstormtaylor/slate/pull/6024) [`a1729221`](https://github.com/ianstormtaylor/slate/commit/a1729221a0c5785f48493177beb81b4b8ef08594) Thanks [@juliankrispel](https://github.com/juliankrispel)! - Fix normalization hanging when merging text under non-selectable elements

## 0.123.0

### Minor Changes

- [#6000](https://github.com/ianstormtaylor/slate/pull/6000) [`8d9bf305`](https://github.com/ianstormtaylor/slate/commit/8d9bf30595a6fad62ff15e302ab489ff46a2515a) Thanks [@nabbydude](https://github.com/nabbydude)! - Added `Location.isPath`, `Location.isPoint`, `Location.isRange`, and `Location.isSpan` functions, as efficient type discriminators.
  Use these instead of `Path.isPath`, `Point.isPoint`, `Range.isRange`, and `Span.isSpan` whenever possible.

## 0.122.0

### Minor Changes

- [#5970](https://github.com/ianstormtaylor/slate/pull/5970) [`893cac3e`](https://github.com/ianstormtaylor/slate/commit/893cac3e4ec9233e8499ad93b2b063dddb22371f) Thanks [@nabbydude](https://github.com/nabbydude)! - Optimized normalizeNode implementation, should work the same, but may behave slightly differently if you give it something really malformed

## 0.121.0

### Minor Changes

- [#5982](https://github.com/ianstormtaylor/slate/pull/5982) [`dd4a77b3`](https://github.com/ianstormtaylor/slate/commit/dd4a77b3c5bb5d2d3cd6a62f49d6f318d30d6727) Thanks [@nabbydude](https://github.com/nabbydude)! - Add `Node.isEditor`, `Node.isElement`, and `Node.isText` as alternative type guards for when we already know the object is a node.
  Use these new functions instead of `Editor.isEditor`, `Element.isElement`, and `Text.isText` whenever possible, the classic functions are only necessary for typechecking an entirely unknown object.
  ===

## 0.120.0

### Patch Changes

- [#5971](https://github.com/ianstormtaylor/slate/pull/5971) [`addf0c51`](https://github.com/ianstormtaylor/slate/commit/addf0c5128bd48693f86a2c97cea133b66dd87e6) Thanks [@nabbydude](https://github.com/nabbydude)! - Removed the last traces of immer and eliminated it as a dependency

## 0.118.1

### Patch Changes

- [#5929](https://github.com/ianstormtaylor/slate/pull/5929) [`fdaa9c80`](https://github.com/ianstormtaylor/slate/commit/fdaa9c8088e81bde2618784b42027be44598d11c) Thanks [@12joan](https://github.com/12joan)! - - Fix error when a non-selectable node has no next or previous node

  - Do not return points from `Editor.positions` that are inside non-selectable nodes
    - Previously, `editor.isSelectable` was handled incorrectly inside `Editor.positions`. When encountering a non-selectable node, it would immediately return the point before or after it (depending on `reverse`), but it would not skip returning points inside the non-selectable node if more than one point was consumed from `Editor.positions`.

- [#5943](https://github.com/ianstormtaylor/slate/pull/5943) [`aaad6717`](https://github.com/ianstormtaylor/slate/commit/aaad6717d2f3a74c2295b59c40bcc86cbb5a9b54) Thanks [@12joan](https://github.com/12joan)! - Fix: The `split: true` option on `Transforms.wrapNodes` does not work correctly when one or more points is at the start or end of a text node.

- [#5926](https://github.com/ianstormtaylor/slate/pull/5926) [`cf10119a`](https://github.com/ianstormtaylor/slate/commit/cf10119ad858b79d624d1e35814f534c20a9d362) Thanks [@12joan](https://github.com/12joan)! - Use generics for the return type of `Node.fragment`

## 0.118.0

### Minor Changes

- [#5923](https://github.com/ianstormtaylor/slate/pull/5923) [`ba33735a`](https://github.com/ianstormtaylor/slate/commit/ba33735a8ca7ca7437e891365451d25a6646a4c7) Thanks [@12joan](https://github.com/12joan)! - - When removing a text node containing the cursor, always perfer placing the cursor in a sibling text node if one exists.
  - Previously, the selection would enter a sibling inline in some circumstances, even when a sibling text node was available.
  - The most noticeable effect of this change occurs when pressing backspace at the start of line N when the last non-empty node in line N-1 is an inline.
    - Before, the cursor would be placed inside the inline.
    - Now, the cursor is placed outside the inline.

## 0.117.2

### Patch Changes

- [#5899](https://github.com/ianstormtaylor/slate/pull/5899) [`94fb04a4`](https://github.com/ianstormtaylor/slate/commit/94fb04a42c0d071c0778dd1369afb360c1ce5f11) Thanks [@12joan](https://github.com/12joan)! - Fix: `editor.selection` is sometimes replaced with a new object even if the selection did not change

## 0.117.0

### Minor Changes

- [#5885](https://github.com/ianstormtaylor/slate/pull/5885) [`c56a98fd`](https://github.com/ianstormtaylor/slate/commit/c56a98fd65183ddd9e0e711e615687bf2437e677) Thanks [@felixfeng33](https://github.com/felixfeng33)! - - Remove `ignoreNonSelectable` option from positions,before,after,nodes.
  - Fix move behavior when encounter non-selectable inline voids.

### Patch Changes

- [#5890](https://github.com/ianstormtaylor/slate/pull/5890) [`9862ae71`](https://github.com/ianstormtaylor/slate/commit/9862ae71bff60d99f423b44937ec9cf662698622) Thanks [@joblolin95](https://github.com/joblolin95)! - Handle backspace correctly for grapheme clusters in Burmese, Hindi, Khmer, Malayalam, Oriya, Punjabi, Tamil, and Telugu.

## 0.116.0

### Patch Changes

- [#5871](https://github.com/ianstormtaylor/slate/pull/5871) [`fb87646e`](https://github.com/ianstormtaylor/slate/commit/fb87646e8643e1d0547134cea9d1f57912f06a92) Thanks [@12joan](https://github.com/12joan)! - - PERF: Use pure JS instead of Immer for applying operations and transforming points and ranges. Immer is now used only for producing fragments.

## 0.115.1

### Patch Changes

- [#5887](https://github.com/ianstormtaylor/slate/pull/5887) [`293aca9c`](https://github.com/ianstormtaylor/slate/commit/293aca9c7aa20ec5b99bbe1130237fa6b7ee758d) Thanks [@12joan](https://github.com/12joan)! - Handle backspace correctly for grapheme clusters in Bengali

## 0.115.0

### Minor Changes

- [#5878](https://github.com/ianstormtaylor/slate/pull/5878) [`11b957a4`](https://github.com/ianstormtaylor/slate/commit/11b957a44171634d032d79ad8feaf548b78e58b0) Thanks [@ahoisl](https://github.com/ahoisl)! - Allow to prevent data-loss in normalizeNode

### Patch Changes

- [#5880](https://github.com/ianstormtaylor/slate/pull/5880) [`de260565`](https://github.com/ianstormtaylor/slate/commit/de260565c70c1a39acd02961f76ede6ff094b881) Thanks [@nabbydude](https://github.com/nabbydude)! - Optimize editor#above and allow passing a location that doesnt exist as long as its parent exists

- [#5875](https://github.com/ianstormtaylor/slate/pull/5875) [`896bc9c7`](https://github.com/ianstormtaylor/slate/commit/896bc9c7c75e929e861e341fc4d7cc7395e8e82a) Thanks [@12joan](https://github.com/12joan)! - Fix: Inserting a fragment containing exactly two blocks merges those blocks together.

- [#5859](https://github.com/ianstormtaylor/slate/pull/5859) [`72532fd2`](https://github.com/ianstormtaylor/slate/commit/72532fd2d7be594251ea26fefb5c1ce8337b76ed) Thanks [@12joan](https://github.com/12joan)! - Optimize `isElement`, `isText`, `isNodeList` and `isEditor` by removing dependency on `is-plain-object` and by performing shallow checks by default. To perform a full check, including all descendants, pass the `{ deep: true }` option to `isElement`, `isNodeList` or `isEditor`.

## 0.114.0

### Minor Changes

- [#5850](https://github.com/ianstormtaylor/slate/pull/5850) [`22a3dda3`](https://github.com/ianstormtaylor/slate/commit/22a3dda36d4362d5dfdb9a75836297dae8cd7f9e) Thanks [@zbeyens](https://github.com/zbeyens)! - - Update `Text.decorations` to return the positions in addition to the leaf nodes: `{ leaf: Text, position?: { start: number, end: number, isFirst: boolean, isLast: boolean } }[]`.

## 0.113.0

### Minor Changes

- [#5843](https://github.com/ianstormtaylor/slate/pull/5843) [`63c0db5b`](https://github.com/ianstormtaylor/slate/commit/63c0db5b862137490baf2883d4378efd0b6311de) Thanks [@12joan](https://github.com/12joan)! - Add `pass` option to `Editor.nodes`, which is passed through to `Node.nodes`.

### Patch Changes

- [#5842](https://github.com/ianstormtaylor/slate/pull/5842) [`463ef3a6`](https://github.com/ianstormtaylor/slate/commit/463ef3a6504020a869fa06e4dd722f72de32677a) Thanks [@wkq](https://github.com/wkq)! - fix: correct dirty path update for Text nodes

## 0.112.0

### Minor Changes

- [#5776](https://github.com/ianstormtaylor/slate/pull/5776) [`5a1c728c`](https://github.com/ianstormtaylor/slate/commit/5a1c728c62bcc6bafe60b9598946bb3adde21cdf) Thanks [@yf-yang](https://github.com/yf-yang)! - Add `merge` optional function to decorations and change related type signatures to `DecoratedRange`. Now developers can specify how two decoration object with the same key but different value are merged together if they overlap"

### Patch Changes

- [#5768](https://github.com/ianstormtaylor/slate/pull/5768) [`4bc552f7`](https://github.com/ianstormtaylor/slate/commit/4bc552f71ff75c4b7ad18386a65dabdd8b4e1bba) Thanks [@ahoisl](https://github.com/ahoisl)! - Keep data in normalization when blocks are not allowed

## 0.110.2

### Patch Changes

- [#5723](https://github.com/ianstormtaylor/slate/pull/5723) [`ee2c4540`](https://github.com/ianstormtaylor/slate/commit/ee2c45408cba9ca827df3bab0696ba5cb5ace886) Thanks [@RavenColEvol](https://github.com/RavenColEvol)! - feat: add Node.getIf method

- [#5725](https://github.com/ianstormtaylor/slate/pull/5725) [`f31167cf`](https://github.com/ianstormtaylor/slate/commit/f31167cf5fa0b4f0385cd4db9123ebe403141e11) Thanks [@WindRunnerMax](https://github.com/WindRunnerMax)! - fix marks at the start of the selection

- [#5729](https://github.com/ianstormtaylor/slate/pull/5729) [`b1a10216`](https://github.com/ianstormtaylor/slate/commit/b1a1021612b504bbc75488d650dc4d3eb926f20c) Thanks [@electroluxcode](https://github.com/electroluxcode)! - feat: add prop surrounds with range

## 0.103.0

### Minor Changes

- [#5621](https://github.com/ianstormtaylor/slate/pull/5621) [`d271c4be`](https://github.com/ianstormtaylor/slate/commit/d271c4be543027be2197f353d7ea61b51e9c48c6) Thanks [@felixfeng33](https://github.com/felixfeng33)! - Add a `shouldMergeNodesRemovePrevNode` editor method to control when `Transforms.mergeNodes` should remove the previous node rather than carrying out a merge operation.

### Patch Changes

- [#5620](https://github.com/ianstormtaylor/slate/pull/5620) [`4470f370`](https://github.com/ianstormtaylor/slate/commit/4470f370570ed1f2dce8b4b58d6117d3a87fa6c0) Thanks [@JohnCosta27](https://github.com/JohnCosta27)! - Making `normalizeNode` capable of normalizing erronous nodes, making slate more resilient.

## 0.102.0

### Minor Changes

- [#5543](https://github.com/ianstormtaylor/slate/pull/5543) [`3aaf3b51`](https://github.com/ianstormtaylor/slate/commit/3aaf3b517c2020c198bffe0f3aa8156746914408) Thanks [@mainhanu](https://github.com/mainhanu)! - Transform.insertNodes & Transform.insertFragment performance optimize

## 0.101.5

### Patch Changes

- [#5316](https://github.com/ianstormtaylor/slate/pull/5316) [`8ba3a9c0`](https://github.com/ianstormtaylor/slate/commit/8ba3a9c0348f73324b7c9ec32a4bbd348564d4f0) Thanks [@GeneralChauhan](https://github.com/GeneralChauhan)! - Punctuation Mark "+" Support Added

## 0.101.4

### Patch Changes

- [#5580](https://github.com/ianstormtaylor/slate/pull/5580) [`a374895b`](https://github.com/ianstormtaylor/slate/commit/a374895b3265ad60dbfe563eaa1a9415a440620e) Thanks [@Kaporos](https://github.com/Kaporos)! - Fix firefox double-click marks issue

## 0.101.1

### Patch Changes

- [#5562](https://github.com/ianstormtaylor/slate/pull/5562) [`91400a8e`](https://github.com/ianstormtaylor/slate/commit/91400a8e341b20194ce2fca078d8ba4b7a0476ea) Thanks [@YaoKaiLun](https://github.com/YaoKaiLun)! - Fix the 'select' parameter of the insertNodes function has been overridden

## 0.100.0

### Minor Changes

- [#5528](https://github.com/ianstormtaylor/slate/pull/5528) [`c4c14882`](https://github.com/ianstormtaylor/slate/commit/c4c14882edf13828f6583a88e50754ce63583bd7) Thanks [@dylans](https://github.com/dylans)! - Update dependencies to React 18, Node 20, TS 5.2, etc.

## 0.94.1

### Patch Changes

- [#5415](https://github.com/ianstormtaylor/slate/pull/5415) [`01f0210b`](https://github.com/ianstormtaylor/slate/commit/01f0210bccfe2c3a81c252f527bad9ded36a68ff) Thanks [@zbeyens](https://github.com/zbeyens)! - `Editor.insertFragment`, `Editor.insertNode`, `Editor.insertText` now accept `options`.
  For all insert methods, the default location is now the editor selection if `at` is not defined, or the end of document if `editor.selection` is not defined.

## 0.94.0

### Minor Changes

- [#5307](https://github.com/ianstormtaylor/slate/pull/5307) [`3243c7e3`](https://github.com/ianstormtaylor/slate/commit/3243c7e34ac2602618c67c88b1b7df07fde1c2ec) Thanks [@zbeyens](https://github.com/zbeyens)! - New Features:

  - All **`Editor`** and **`Transforms`** methods now call **`editor`** methods. For example: **`Transforms.insertBreak`** now calls **`editor.insertBreak`**.
  - **`editor.setNodes`** now calls **`setNodes`**, an exported function that implements the default editor behavior.
  - You can now override **`editor.setNodes`** with your own implementation.
  - You can use either **`Editor.setNodes`** or **`editor.setNodes`** in your code, and both will use your overridden behavior.

  The **`editor`** object now has many more methods:

  ```tsx
  export interface BaseEditor {
    // Core state.

    children: Descendant[]
    selection: Selection
    operations: Operation[]
    marks: EditorMarks | null

    // Overrideable core methods.

    apply: (operation: Operation) => void
    getDirtyPaths: (operation: Operation) => Path[]
    getFragment: () => Descendant[]
    isElementReadOnly: (element: Element) => boolean
    isSelectable: (element: Element) => boolean
    markableVoid: (element: Element) => boolean
    normalizeNode: (
      entry: NodeEntry,
      options?: { operation?: Operation }
    ) => void
    onChange: (options?: { operation?: Operation }) => void
    shouldNormalize: ({
      iteration,
      dirtyPaths,
      operation,
    }: {
      iteration: number
      initialDirtyPathsLength: number
      dirtyPaths: Path[]
      operation?: Operation
    }) => boolean

    // Overrideable core transforms.

    addMark: OmitFirstArg<typeof Editor.addMark>
    collapse: OmitFirstArg<typeof Transforms.collapse>
    delete: OmitFirstArg<typeof Transforms.delete>
    deleteBackward: (unit: TextUnit) => void
    deleteForward: (unit: TextUnit) => void
    deleteFragment: OmitFirstArg<typeof Editor.deleteFragment>
    deselect: OmitFirstArg<typeof Transforms.deselect>
    insertBreak: OmitFirstArg<typeof Editor.insertBreak>
    insertFragment: OmitFirstArg<typeof Transforms.insertFragment>
    insertNode: OmitFirstArg<typeof Editor.insertNode>
    insertNodes: OmitFirstArg<typeof Transforms.insertNodes>
    insertSoftBreak: OmitFirstArg<typeof Editor.insertSoftBreak>
    insertText: OmitFirstArg<typeof Transforms.insertText>
    liftNodes: OmitFirstArg<typeof Transforms.liftNodes>
    mergeNodes: OmitFirstArg<typeof Transforms.mergeNodes>
    move: OmitFirstArg<typeof Transforms.move>
    moveNodes: OmitFirstArg<typeof Transforms.moveNodes>
    normalize: OmitFirstArg<typeof Editor.normalize>
    removeMark: OmitFirstArg<typeof Editor.removeMark>
    removeNodes: OmitFirstArg<typeof Transforms.removeNodes>
    select: OmitFirstArg<typeof Transforms.select>
    setNodes: <T extends Node>(
      props: Partial<T>,
      options?: {
        at?: Location
        match?: NodeMatch<T>
        mode?: MaximizeMode
        hanging?: boolean
        split?: boolean
        voids?: boolean
        compare?: PropsCompare
        merge?: PropsMerge
      }
    ) => void
    setNormalizing: OmitFirstArg<typeof Editor.setNormalizing>
    setPoint: OmitFirstArg<typeof Transforms.setPoint>
    setSelection: OmitFirstArg<typeof Transforms.setSelection>
    splitNodes: OmitFirstArg<typeof Transforms.splitNodes>
    unsetNodes: OmitFirstArg<typeof Transforms.unsetNodes>
    unwrapNodes: OmitFirstArg<typeof Transforms.unwrapNodes>
    withoutNormalizing: OmitFirstArg<typeof Editor.withoutNormalizing>
    wrapNodes: OmitFirstArg<typeof Transforms.wrapNodes>

    // Overrideable core queries.

    above: <T extends Ancestor>(
      options?: EditorAboveOptions<T>
    ) => NodeEntry<T> | undefined
    after: OmitFirstArg<typeof Editor.after>
    before: OmitFirstArg<typeof Editor.before>
    edges: OmitFirstArg<typeof Editor.edges>
    elementReadOnly: OmitFirstArg<typeof Editor.elementReadOnly>
    end: OmitFirstArg<typeof Editor.end>
    first: OmitFirstArg<typeof Editor.first>
    fragment: OmitFirstArg<typeof Editor.fragment>
    getMarks: OmitFirstArg<typeof Editor.marks>
    hasBlocks: OmitFirstArg<typeof Editor.hasBlocks>
    hasInlines: OmitFirstArg<typeof Editor.hasInlines>
    hasPath: OmitFirstArg<typeof Editor.hasPath>
    hasTexts: OmitFirstArg<typeof Editor.hasTexts>
    isBlock: OmitFirstArg<typeof Editor.isBlock>
    isEdge: OmitFirstArg<typeof Editor.isEdge>
    isEmpty: OmitFirstArg<typeof Editor.isEmpty>
    isEnd: OmitFirstArg<typeof Editor.isEnd>
    isInline: OmitFirstArg<typeof Editor.isInline>
    isNormalizing: OmitFirstArg<typeof Editor.isNormalizing>
    isStart: OmitFirstArg<typeof Editor.isStart>
    isVoid: OmitFirstArg<typeof Editor.isVoid>
    last: OmitFirstArg<typeof Editor.last>
    leaf: OmitFirstArg<typeof Editor.leaf>
    levels: <T extends Node>(
      options?: EditorLevelsOptions<T>
    ) => Generator<NodeEntry<T>, void, undefined>
    next: <T extends Descendant>(
      options?: EditorNextOptions<T>
    ) => NodeEntry<T> | undefined
    node: OmitFirstArg<typeof Editor.node>
    nodes: <T extends Node>(
      options?: EditorNodesOptions<T>
    ) => Generator<NodeEntry<T>, void, undefined>
    parent: OmitFirstArg<typeof Editor.parent>
    path: OmitFirstArg<typeof Editor.path>
    pathRef: OmitFirstArg<typeof Editor.pathRef>
    pathRefs: OmitFirstArg<typeof Editor.pathRefs>
    point: OmitFirstArg<typeof Editor.point>
    pointRef: OmitFirstArg<typeof Editor.pointRef>
    pointRefs: OmitFirstArg<typeof Editor.pointRefs>
    positions: OmitFirstArg<typeof Editor.positions>
    previous: <T extends Node>(
      options?: EditorPreviousOptions<T>
    ) => NodeEntry<T> | undefined
    range: OmitFirstArg<typeof Editor.range>
    rangeRef: OmitFirstArg<typeof Editor.rangeRef>
    rangeRefs: OmitFirstArg<typeof Editor.rangeRefs>
    start: OmitFirstArg<typeof Editor.start>
    string: OmitFirstArg<typeof Editor.string>
    unhangRange: OmitFirstArg<typeof Editor.unhangRange>
    void: OmitFirstArg<typeof Editor.void>
  }
  ```

  Note:

  - None of these method implementations have changed.
  - **`getMarks`** is an exception, as there is already **`editor.marks`** that stores the current marks.
  - **`Transforms.insertText`** has not been moved to **`editor`** yet: there is already an **`editor.insertText`** method with extended behavior. This may change in a future release, but this release is trying to avoid any breaking changes.
  - **`editor.insertText`** has a new argument (third): **`options?: TextInsertTextOptions`** to match **`Transforms.insertText`**.

  Bug Fixes:

  - Moving JSDoc's to the interface type to allow IDEs access to the interface methods.

### Patch Changes

- [#5396](https://github.com/ianstormtaylor/slate/pull/5396) [`bc945eb1`](https://github.com/ianstormtaylor/slate/commit/bc945eb12c612ef2688869d256416c8e37e32c07) Thanks [@Moerphy](https://github.com/Moerphy)! - Correct core normalization that could cause wrong nodes to be removed

## 0.93.0

### Minor Changes

- [#5374](https://github.com/ianstormtaylor/slate/pull/5374) [`b52e08b0`](https://github.com/ianstormtaylor/slate/commit/b52e08b0eafdcf1c77439e282c9dc89a4c72fbf1) Thanks [@12joan](https://github.com/12joan)! - - Add `isSelectable` to `editor` (default true). A non-selectable element is skipped over when navigating using arrow keys.
  - Add `ignoreNonSelectable` to `Editor.nodes`, `Editor.positions`, `Editor.after` and `Editor.before` (default false)
  - `Transforms.move` ignores non-selectable elements

* [#5374](https://github.com/ianstormtaylor/slate/pull/5374) [`b52e08b0`](https://github.com/ianstormtaylor/slate/commit/b52e08b0eafdcf1c77439e282c9dc89a4c72fbf1) Thanks [@12joan](https://github.com/12joan)! - - Add `isElementReadOnly` to `editor`. A read-only element behaves much like a void with regard to selection and deletion, but renders its `children` the same as any other non-void node.

## 0.91.4

### Patch Changes

- [#5311](https://github.com/ianstormtaylor/slate/pull/5311) [`0ac72a62`](https://github.com/ianstormtaylor/slate/commit/0ac72a626c41a9e259dc945b408d09367eca4b3f) Thanks [@zbeyens](https://github.com/zbeyens)! - Fix #5295 regression. `editor.shouldNormalize` new option: `initialDirtyPathsLength: number`

## 0.91.3

### Patch Changes

- [#5295](https://github.com/ianstormtaylor/slate/pull/5295) [`84f811a7`](https://github.com/ianstormtaylor/slate/commit/84f811a79c9b76050cb3dbe424efca3192cc44c6) Thanks [@zbeyens](https://github.com/zbeyens)! - New `editor` method that can be overridden to control when the normalization should stop. Default behavior (unchanged) is to throw an error when it iterates over 42 times the dirty paths length.

  ```ts
  shouldNormalize: ({
    iteration,
    dirtyPaths,
    operation,
  }: {
    iteration: number
    dirtyPaths: Path[]
    operation?: Operation
  }) => boolean
  ```

  - `editor.onChange` signature change: `(options?: { operation?: Operation }) => void` where `operation` is triggering the function.
  - `editor.normalizeNode` signature change: `(entry: NodeEntry, options?: { operation?: Operation }) => void` where `operation` is triggering the function.
  - `EditorNormalizeOptions` new option `operation?: Operation` where `operation` is triggering the function.

## 0.91.1

### Patch Changes

- [#5251](https://github.com/ianstormtaylor/slate/pull/5251) [`6fa4b954`](https://github.com/ianstormtaylor/slate/commit/6fa4b954a5e4c67cff87d00b1253b2a838c0db94) Thanks [@YaoKaiLun](https://github.com/YaoKaiLun)! - Fix the cursor jump to an unexpected position after deleting in android

## 0.90.0

### Patch Changes

- [#5278](https://github.com/ianstormtaylor/slate/pull/5278) [`9c4097a2`](https://github.com/ianstormtaylor/slate/commit/9c4097a26fa92718e6f4fc1f984a70fb5af42ca2) Thanks [@kylemclean](https://github.com/kylemclean)! - Revert to using inline styles for default editor styles

## 0.88.1

### Patch Changes

- [#5235](https://github.com/ianstormtaylor/slate/pull/5235) [`36203b3f`](https://github.com/ianstormtaylor/slate/commit/36203b3f10fc1ee154923c7c75ce7912fec1e6f7) Thanks [@ppiotrowicz](https://github.com/ppiotrowicz)! - Fixed Editor.above method that always returned undefined with Point location

## 0.87.0

### Minor Changes

- [#5206](https://github.com/ianstormtaylor/slate/pull/5206) [`96b7fcdb`](https://github.com/ianstormtaylor/slate/commit/96b7fcdbf98a7c8908f5d9613d9898cb24a8ae47) Thanks [@kylemclean](https://github.com/kylemclean)! - Use stylesheet for default styles on Editable components

## 0.86.0

### Patch Changes

- [#5189](https://github.com/ianstormtaylor/slate/pull/5189) [`fbc9838f`](https://github.com/ianstormtaylor/slate/commit/fbc9838fd72e78bfa9af49013981939773dcca11) Thanks [@SmilinBrian](https://github.com/SmilinBrian)! - Add hanging option to unsetNodes so it matches setNodes

* [#5193](https://github.com/ianstormtaylor/slate/pull/5193) [`6909a8f7`](https://github.com/ianstormtaylor/slate/commit/6909a8f7da0f70b1ef3b5c3a665e8d0d09e6fa99) Thanks [@SmilinBrian](https://github.com/SmilinBrian)! - Stops Editor.unhangRange() from adjusting the range in some cases when it was not actually hanging

- [#5186](https://github.com/ianstormtaylor/slate/pull/5186) [`e416d00b`](https://github.com/ianstormtaylor/slate/commit/e416d00b6c95d05a1e10f738bfbbddd6cb940ab6) Thanks [@SmilinBrian](https://github.com/SmilinBrian)! - Report marks applied to a markableVoid if selection is collapsed

## 0.85.0

### Patch Changes

- [#5135](https://github.com/ianstormtaylor/slate/pull/5135) [`346f6572`](https://github.com/ianstormtaylor/slate/commit/346f6572fc8fdb6504bb18d8676f5bdeef7014eb) Thanks [@SmilinBrian](https://github.com/SmilinBrian)! - Allow void elements to receive marks via markableVoid()

* [#5168](https://github.com/ianstormtaylor/slate/pull/5168) [`3c49ff28`](https://github.com/ianstormtaylor/slate/commit/3c49ff28b3d188f69d8361bd682b7e8d0a1c13b6) Thanks [@i-artist](https://github.com/i-artist)! - Fixed above method that failed to get parentEntry when selection was range

## 0.84.0

### Minor Changes

- [#5137](https://github.com/ianstormtaylor/slate/pull/5137) [`a2184d86`](https://github.com/ianstormtaylor/slate/commit/a2184d86571cfd0d89beb67863c444a988174937) Thanks [@mainhanu](https://github.com/mainhanu)! - transform.delete and transform.insertFragment performance optimize

## 0.82.1

### Patch Changes

- [#5069](https://github.com/ianstormtaylor/slate/pull/5069) [`46d113fe`](https://github.com/ianstormtaylor/slate/commit/46d113fe1e102c87772681fdd90a086e37a3200d) Thanks [@krenzke](https://github.com/krenzke)! - Expose getDirtyPaths method on Editor object to allow for customization

## 0.82.0

### Patch Changes

- [#4988](https://github.com/ianstormtaylor/slate/pull/4988) [`fbab6331`](https://github.com/ianstormtaylor/slate/commit/fbab6331a5ecebd9e98c6c8c87d6f4b3b7c43bd0) Thanks [@BitPhinix](https://github.com/BitPhinix)! - Android input handling rewrite, replace composition insert prefixes with decoration based mark placeholders

## 0.81.3

### Patch Changes

- [#5042](https://github.com/ianstormtaylor/slate/pull/5042) [`11a93e65`](https://github.com/ianstormtaylor/slate/commit/11a93e65de4b197a43777e575caf13d7a05d5dc9) Thanks [@bryanph](https://github.com/bryanph)! - Upgrade next.js and source-map-loader packages

* [#5018](https://github.com/ianstormtaylor/slate/pull/5018) [`f13cd6b9`](https://github.com/ianstormtaylor/slate/commit/f13cd6b9180e18201b2a001b6f5d109218071319) Thanks [@ulion](https://github.com/ulion)! - Fix for insertFragment text/inline + block mixed fragments.

## 0.81.2

### Patch Changes

- [#5029](https://github.com/ianstormtaylor/slate/pull/5029) [`736662f8`](https://github.com/ianstormtaylor/slate/commit/736662f80838902f8560554fae704c13c5d8e227) Thanks [@hanagejet](https://github.com/hanagejet)! - fix: `Path.previous()` dose not working when path is `null`

## 0.81.1

### Patch Changes

- [#5015](https://github.com/ianstormtaylor/slate/pull/5015) [`9ae37287`](https://github.com/ianstormtaylor/slate/commit/9ae372875df1ee3ef6041f5d6bd2f57ee8291ea0) Thanks [@tithanayut](https://github.com/tithanayut)! - Fix deleteBackward behavior for Thai script where deleting N character(s) backward should delete
  N code point(s) instead of an entire grapheme cluster

## 0.81.0

### Minor Changes

- [#4999](https://github.com/ianstormtaylor/slate/pull/4999) [`fe13a8f9`](https://github.com/ianstormtaylor/slate/commit/fe13a8f9e750569342ee004951e34233ab6614bf) Thanks [@alexandercampbell](https://github.com/alexandercampbell)! - Add new Slate.Scrubber interface to allow scrubbing end user data from exception
  text. The default behavior remains unchanged.

## 0.80.0

### Minor Changes

- [#4892](https://github.com/ianstormtaylor/slate/pull/4892) [`d2fc25c3`](https://github.com/ianstormtaylor/slate/commit/d2fc25c3c31453597f59cd2ac6ba087a1beb1fe3) Thanks [@suilang](https://github.com/suilang)! - update insertText logic when selection is not collapsed

### Patch Changes

- [#5008](https://github.com/ianstormtaylor/slate/pull/5008) [`e9ea2815`](https://github.com/ianstormtaylor/slate/commit/e9ea2815950fc6b78fb0a2ba0e5d95c8553ac023) Thanks [@steve-codaio](https://github.com/steve-codaio)! - Revert to previous position behavior around inline voids

## 0.78.0

### Minor Changes

- [#4974](https://github.com/ianstormtaylor/slate/pull/4974) [`3b7a1bf7`](https://github.com/ianstormtaylor/slate/commit/3b7a1bf72d0c3951416c771f7f149bfbda411111) Thanks [@dylans](https://github.com/dylans)! - Added types for options and common string literals, thanks @JoshuaKGoldberg

## 0.77.2

### Patch Changes

- [#4952](https://github.com/ianstormtaylor/slate/pull/4952) [`9ce0a08c`](https://github.com/ianstormtaylor/slate/commit/9ce0a08c2a8b2b72df14141a06ca08825a66d472) Thanks [@steve-codaio](https://github.com/steve-codaio)! - Fix positions iteration when starting inside an inline void node

## 0.77.0

### Patch Changes

- [#4939](https://github.com/ianstormtaylor/slate/pull/4939) [`c39c8082`](https://github.com/ianstormtaylor/slate/commit/c39c8082a97dec8fc9ba64568d817ba87e348b48) Thanks [@ahoisl](https://github.com/ahoisl)! - Fix pointRef leaks caused by not unref'ing

## 0.76.1

### Patch Changes

- [#4914](https://github.com/ianstormtaylor/slate/pull/4914) [`aff67312`](https://github.com/ianstormtaylor/slate/commit/aff67312cbfa7e45df5cf6abcaec9f4f7d5f1a89) Thanks [@sennpang](https://github.com/sennpang)! - Fixed Triple click selection and copy&paste in read-only mode

## 0.76.0

### Minor Changes

- [#4873](https://github.com/ianstormtaylor/slate/pull/4873) [`20acca4b`](https://github.com/ianstormtaylor/slate/commit/20acca4bc8f31bd1aa6fbca2c49aaae5f31cadfe) Thanks [@bryanph](https://github.com/bryanph)! - A different behavior for inserting a soft break with shift+enter is quite common in rich text editors. Right now you have to do this in onKeyDown which is not so nice. This adds a separate insertSoftBreak method on the editor instance that gets called when a soft break is inserted. This maintains the current default behavior for backwards compatibility (it just splits the block). But at least you can easily overwrite it now.

  If you rely on overwriting editor.insertBreak for extra behavior for soft breaks this might be a breaking change for you and you should overwrite editor.insertSoftBreak instead.

### Patch Changes

- [#4912](https://github.com/ianstormtaylor/slate/pull/4912) [`43ca2b56`](https://github.com/ianstormtaylor/slate/commit/43ca2b56c8bd8bcc30dd38808dd191f804d53ae4) Thanks [@zhugexinxin](https://github.com/zhugexinxin)! - feat: add merge to setNodes and test

## 0.75.0

### Patch Changes

- [#4889](https://github.com/ianstormtaylor/slate/pull/4889) [`970523f`](https://github.com/ianstormtaylor/slate/commit/970523f881bf1918f91cb9de87c961dfb965e8a1)(https://github.com/ianstormtaylor/slate/commit/970523f881bf1918f91cb9de87c961dfb965e8a1) Thanks [@zhugexinxin](https://github.com/zhugexinxin)! - feat: add custom compare node props

## 0.73.1

### Patch Changes

- [#4858](https://github.com/ianstormtaylor/slate/pull/4858) [`33be22f3`](https://github.com/ianstormtaylor/slate/commit/33be22f3e3a0321ded199b13c0d97ae577c6b941) Thanks [@TheSpyder](https://github.com/TheSpyder)! - Reverted #4804 as it triggered an exception when inserting text with multi-block selection

## 0.73.0

### Minor Changes

- [#4848](https://github.com/ianstormtaylor/slate/pull/4848) [`482b090e`](https://github.com/ianstormtaylor/slate/commit/482b090e6f6f4c5fbc85e6dd2ea65387156ae8b5) Thanks [@rockettomatooo](https://github.com/rockettomatooo)! - fix point transform for insert_text operations to account for affinity

## 0.72.8

### Patch Changes

- [#4804](https://github.com/ianstormtaylor/slate/pull/4804) [`03861afc`](https://github.com/ianstormtaylor/slate/commit/03861afc62c3b27339d20151ca8a3e52f51ff973) Thanks [@suilang](https://github.com/suilang)! - update insertText logic when selection is not collapsed

## 0.72.3

### Patch Changes

- [#4703](https://github.com/ianstormtaylor/slate/pull/4703) [`205d4b7e`](https://github.com/ianstormtaylor/slate/commit/205d4b7e66b30ec911e8968a736593aaf2be1567) Thanks [@e1himself](https://github.com/e1himself)! - Add tests for Editor.unhangRange() behavior

## 0.72.2

### Patch Changes

- [#4729](https://github.com/ianstormtaylor/slate/pull/4729) [`ab62da20`](https://github.com/ianstormtaylor/slate/commit/ab62da2064921f534ce158f20cd853d2d904f6f6) Thanks [@ahoisl](https://github.com/ahoisl)! - chore: add vscode launch.json debug config

* [#4735](https://github.com/ianstormtaylor/slate/pull/4735) [`e5427ddd`](https://github.com/ianstormtaylor/slate/commit/e5427dddfc57b4362b7545e9971cdfb9b05d5c3d) Thanks [@steve-codaio](https://github.com/steve-codaio)! - Optimize path transforms during normalization

## 0.72.0

### Patch Changes

- [#4708](https://github.com/ianstormtaylor/slate/pull/4708) [`2fc7ad92`](https://github.com/ianstormtaylor/slate/commit/2fc7ad924cfbb75de59f685eeabb0375769201b9) Thanks [@bryanph](https://github.com/bryanph)! - Allow `Operation` type to be extended

  For example:

  ```
  import type { BaseOperation } from 'slate'

  type CustomOperation =
   | BaseOperation
   | YourCustomOperation
   | AnotherCustomOperation

  declare module 'slate' {
    interface CustomTypes {
      Operation: CustomOperation;
    }
  }
  ```

## 0.71.0

### Minor Changes

- [#4672](https://github.com/ianstormtaylor/slate/pull/4672) [`2523dc4f`](https://github.com/ianstormtaylor/slate/commit/2523dc4f6e7fee81baf77a67da4c3adaab921f15) Thanks [@VictorBaron](https://github.com/VictorBaron)! - Fix - deep-equals was always returning true when array props were equals.

### Patch Changes

- [#4671](https://github.com/ianstormtaylor/slate/pull/4671) [`e3afda94`](https://github.com/ianstormtaylor/slate/commit/e3afda946685795237f748e76c7bb051c09cb7fa) Thanks [@unageek](https://github.com/unageek)! - Fixed the issue where the cursor jumps more than one character unexpectedly

## 0.70.0

### Minor Changes

- [#4565](https://github.com/ianstormtaylor/slate/pull/4565) [`5818aca5`](https://github.com/ianstormtaylor/slate/commit/5818aca5038f38465a5769fe944f184be0255341) Thanks [@oliger](https://github.com/oliger)! - Fix issue with unicode 1.1 smileys followed by a variation selector.

### Patch Changes

- [#4638](https://github.com/ianstormtaylor/slate/pull/4638) [`e0f41514`](https://github.com/ianstormtaylor/slate/commit/e0f41514a1e0e866297904be16eff82702e8afd8) Thanks [@e1himself](https://github.com/e1himself)! - Improve typescript type of `props` argument of `Transforms.setNodes()`

## 0.67.1

### Patch Changes

- [#4578](https://github.com/ianstormtaylor/slate/pull/4578) [`67badb7d`](https://github.com/ianstormtaylor/slate/commit/67badb7dd03c6d36d31b90689247553c0386d771) Thanks [@jameshfisher](https://github.com/jameshfisher)! - Allow typing at the end of inline elements

## 0.66.5

### Patch Changes

- [#4552](https://github.com/ianstormtaylor/slate/pull/4552) [`37d60c58`](https://github.com/ianstormtaylor/slate/commit/37d60c58b8d4fb844f31888b518be6c2a01fb110) Thanks [@clauderic](https://github.com/clauderic)! - Only apply Firefox `toSlatePoint()` offset fix when the cloned contents end in `\n\n` instead of just `\n`.

## 0.66.2

### Patch Changes

- [#4523](https://github.com/ianstormtaylor/slate/pull/4523) [`0da12c17`](https://github.com/ianstormtaylor/slate/commit/0da12c17dc0484f065af2a270d352593a65c1577) Thanks [@steve-codaio](https://github.com/steve-codaio)! - Fix setNodes when called with 'split' and a collapsed range

## 0.66.1

### Patch Changes

- [#4518](https://github.com/ianstormtaylor/slate/pull/4518) [`6ec399d4`](https://github.com/ianstormtaylor/slate/commit/6ec399d4db60f1a8d59268c333b43a26dc518b79) Thanks [@TheSpyder](https://github.com/TheSpyder)! - Fixed flaw in deep-equal algorithm when dealing with nested mark objects

* [#4511](https://github.com/ianstormtaylor/slate/pull/4511) [`2af6868d`](https://github.com/ianstormtaylor/slate/commit/2af6868d41b8d797eebdcba5edb18638fe62fd45) Thanks [@dylans](https://github.com/dylans)! - update release process for yarn 3

- [#4516](https://github.com/ianstormtaylor/slate/pull/4516) [`59ca7a8f`](https://github.com/ianstormtaylor/slate/commit/59ca7a8f518c7735c89148ff1d9a8ae9dcf4297f) Thanks [@dylans](https://github.com/dylans)! - another attempt to get the automated changeset workflow working again

## 0.66.0

### Minor Changes

- [#4489](https://github.com/ianstormtaylor/slate/pull/4489) [`1b560de3`](https://github.com/ianstormtaylor/slate/commit/1b560de3e13d08cdc95d7f659a497ff0f07d296a) Thanks [@nemanja-tosic](https://github.com/nemanja-tosic)! - Fix paste to empty node losing structure of first block

* [#4326](https://github.com/ianstormtaylor/slate/pull/4326) [`00259003`](https://github.com/ianstormtaylor/slate/commit/0025900349b2c2ff92c044b97389969fa32a9200) Thanks [@oliger](https://github.com/oliger)! - Add support for [flag](https://emojipedia.org/emoji-flag-sequence/), [keycap](https://emojipedia.org/emoji-keycap-sequence/) and [tag](https://emojipedia.org/emoji-tag-sequence/) unicode sequences.

- [#4276](https://github.com/ianstormtaylor/slate/pull/4276) [`6f47cbbe`](https://github.com/ianstormtaylor/slate/commit/6f47cbbe0d8f320be8baf02a6e26d756d226cfca) Thanks [@TheSpyder](https://github.com/TheSpyder)! - Switched from `fast-deep-equal` to a custom deep equality check. This restores the ability for text nodes with mark values set to `undefined` to merge with text nodes missing those keys.

* [#4431](https://github.com/ianstormtaylor/slate/pull/4431) [`55ff8f00`](https://github.com/ianstormtaylor/slate/commit/55ff8f00e46e5fd0f2aef41da321c02b6d3a0f70) Thanks [@TheSpyder](https://github.com/TheSpyder)! - Fixed regression in #4208 where normalization on empty block nodes could not be overridden

- [#3820](https://github.com/ianstormtaylor/slate/pull/3820) [`c6203a2d`](https://github.com/ianstormtaylor/slate/commit/c6203a2d682325e550d4f4b9fc3ee3ca3429e466) Thanks [@githoniel](https://github.com/githoniel)! - unwrapNode call liftNode in reverse order to keep nested block

* [#4428](https://github.com/ianstormtaylor/slate/pull/4428) [`b47d3fd1`](https://github.com/ianstormtaylor/slate/commit/b47d3fd191c6b76585898ec9b8c490f15dcff2da) Thanks [@TheSpyder](https://github.com/TheSpyder)! - Don't set `null` in `set_node`'s `newProperties` object when using `Transforms.unsetNodes()`

### Patch Changes

- [#4132](https://github.com/ianstormtaylor/slate/pull/4132) [`48b71294`](https://github.com/ianstormtaylor/slate/commit/48b7129447347c9cf7a0535026287896ef59779b) Thanks [@ulion](https://github.com/ulion)! - Make onDomSelectionChange trigger after onClick.

* [#4500](https://github.com/ianstormtaylor/slate/pull/4500) [`50bb3d7e`](https://github.com/ianstormtaylor/slate/commit/50bb3d7e32d640957018831526235ca656963f1d) Thanks [@tubbo](https://github.com/tubbo)! - Upgrade `is-plain-object` to v5.0.0

- [#4482](https://github.com/ianstormtaylor/slate/pull/4482) [`dd752df1`](https://github.com/ianstormtaylor/slate/commit/dd752df11dc90da6bd6add88d1cfa6f00f03912b) Thanks [@Jokcy](https://github.com/Jokcy)! - Fix cursor not correct issue after insert multiple nodes with `Transform.insertNodes`

* [#4296](https://github.com/ianstormtaylor/slate/pull/4296) [`479a7591`](https://github.com/ianstormtaylor/slate/commit/479a759108bc0f903715e08d542307566b077227) Thanks [@kellyjosephprice](https://github.com/kellyjosephprice)! - Fix mergeNodes moving node into parent sibling

- [#4458](https://github.com/ianstormtaylor/slate/pull/4458) [`95c759a1`](https://github.com/ianstormtaylor/slate/commit/95c759a19c1e057bbc99148867298a73b014831d) Thanks [@taj-codaio](https://github.com/taj-codaio)! - Normalization now removes empty text nodes after nonempty nodes with differing styles, but before inline nodes.

* [#4505](https://github.com/ianstormtaylor/slate/pull/4505) [`269e59c9`](https://github.com/ianstormtaylor/slate/commit/269e59c93aea31cdb438e9cc07d34cec0e482798) Thanks [@dylans](https://github.com/dylans)! - Immer 9 security update, refactor to support immer 9 API changes

## 0.65.3

### Patch Changes

- [#4253](https://github.com/ianstormtaylor/slate/pull/4253) [`0214b630`](https://github.com/ianstormtaylor/slate/commit/0214b630778e7fa3b6ebcdf6cd9a8e4cf7351bd3) Thanks [@TheSpyder](https://github.com/TheSpyder)! - Fix `Transforms.wrapNodes` crashing when the `match` function matched only the editor

* [#4049](https://github.com/ianstormtaylor/slate/pull/4049) [`6c844227`](https://github.com/ianstormtaylor/slate/commit/6c8442272105ec78b88d38efecb7aab9bb4e41de) Thanks [@ulion](https://github.com/ulion)! - Fix ios chrome ime double input issue.

- [#4421](https://github.com/ianstormtaylor/slate/pull/4421) [`237edc6e`](https://github.com/ianstormtaylor/slate/commit/237edc6ea616c9171611e632e146872a245bdb0e) Thanks [@jaked](https://github.com/jaked)! - fix decorate bug (#4277) without adding extra layers of render tree

* [#4349](https://github.com/ianstormtaylor/slate/pull/4349) [`236754c4`](https://github.com/ianstormtaylor/slate/commit/236754c4d2811d50f8e116cfd5de8d7619553cd9) Thanks [@imdbsd](https://github.com/imdbsd)! - Add isElementType utility to Element interface

## 0.63.0

### Minor Changes

- [#4230](https://github.com/ianstormtaylor/slate/pull/4230) [`796389c7`](https://github.com/ianstormtaylor/slate/commit/796389c7d3d9cead1493abcba6c678cb9dfa979f) Thanks [@TheSpyder](https://github.com/TheSpyder)! - Applying invalid `insert_node` operations will now throw an exception for all invalid paths, not just invalid parent paths.

### Patch Changes

- [#4245](https://github.com/ianstormtaylor/slate/pull/4245) [`b33a531b`](https://github.com/ianstormtaylor/slate/commit/b33a531bd0395ecb23bd9fd1ac1cd1c3b31f92ca) Thanks [@JonasKruckenberg](https://github.com/JonasKruckenberg)! - Removed lodash dependecy to reduce bundled footprint

* [#4208](https://github.com/ianstormtaylor/slate/pull/4208) [`feb293aa`](https://github.com/ianstormtaylor/slate/commit/feb293aaa2c02fe3ad319bd021e66908ee770a6e) Thanks [@TheSpyder](https://github.com/TheSpyder)! - Fix `Error: Cannot get the start point in the node at path [...] because it has no start text node` caused by normalizing a document where some elements have no children

- [#4230](https://github.com/ianstormtaylor/slate/pull/4230) [`796389c7`](https://github.com/ianstormtaylor/slate/commit/796389c7d3d9cead1493abcba6c678cb9dfa979f) Thanks [@TheSpyder](https://github.com/TheSpyder)! - Exceptions in `editor.apply()` and `Editor.withoutNormalizing()` will no longer leave the editor in an invalid state

* [#4227](https://github.com/ianstormtaylor/slate/pull/4227) [`e6413d46`](https://github.com/ianstormtaylor/slate/commit/e6413d46256f6fc60549974242d3ff6ba61e2968) Thanks [@ulion](https://github.com/ulion)! - Fixed a bug that would allow multiple changes to be scheduled at the same time.

## 0.62.1

### Patch Changes

- [#4193](https://github.com/ianstormtaylor/slate/pull/4193) [`fd70dc0b`](https://github.com/ianstormtaylor/slate/commit/fd70dc0b2c0d06edb9490874fb831161b9759cba) Thanks [@beorn](https://github.com/beorn)! - Fixed insert and remove text operations to no-op without any text.

* [#4078](https://github.com/ianstormtaylor/slate/pull/4078) [`2dad21d1`](https://github.com/ianstormtaylor/slate/commit/2dad21d1d75750e7148b10bdea3ce921a79cbf33) Thanks [@TheSpyder](https://github.com/TheSpyder)! - Fixed inversion of `set_node` operations that delete properties on nodes.

- [#4168](https://github.com/ianstormtaylor/slate/pull/4168) [`95f402c5`](https://github.com/ianstormtaylor/slate/commit/95f402c59414331b2eeca9a19bd2c73c0ab6cd6c) Thanks [@ridhambhat](https://github.com/ridhambhat)! - Fixed a bug in splitting and applying overlapping marks to text nodes.

## 0.62.0

### Minor Changes

- [`c6002024`](https://github.com/ianstormtaylor/slate/commit/c60020244b9d25094edb0ffcca8b49dead9b31dc) - **Updated `Text.equals` to deeply compare text node properties.** Previously it only did a shallow comparison, but this made it harder to keep track of more complex data structures at the text level.

* [#4154](https://github.com/ianstormtaylor/slate/pull/4154) [`7283c51f`](https://github.com/ianstormtaylor/slate/commit/7283c51feb83cb8522bc16efce09bb01c29400b9) Thanks [@ianstormtaylor](https://github.com/ianstormtaylor)! - **Start using [🦋 Changesets](https://github.com/atlassian/changesets) to manage releases.** Going forward, whenever a pull request is made that fixes or adds functionality to Slate, it will need to be accompanied by a changset Markdown file describing the change. These files will be automatically used in the release process when bump the versions of Slate and compiling the changelog.

- [`c6002024`](https://github.com/ianstormtaylor/slate/commit/c60020244b9d25094edb0ffcca8b49dead9b31dc) - **Added support for custom selection properties.** Previously you could set custom properties on the selection objects but it was not a fully supported feature because there was no way to delete them later. Now custom properties are officially supported and deleting them once set is possible.

### Patch Changes

- [`c6002024`](https://github.com/ianstormtaylor/slate/commit/c60020244b9d25094edb0ffcca8b49dead9b31dc) - Fixed `move_node` operations to normalize the node in question.

* [`c6002024`](https://github.com/ianstormtaylor/slate/commit/c60020244b9d25094edb0ffcca8b49dead9b31dc) - Added memoization logic to `Node.isNodeList` and `Editor.isEditor` to speed up common code paths.

- [`c6002024`](https://github.com/ianstormtaylor/slate/commit/c60020244b9d25094edb0ffcca8b49dead9b31dc) - Fixed a bug when merging deeply nested multi-child nodes.

* [`c6002024`](https://github.com/ianstormtaylor/slate/commit/c60020244b9d25094edb0ffcca8b49dead9b31dc) - Fixed a bug when deleting a hanging range with a trailing void block node.

- [`c6002024`](https://github.com/ianstormtaylor/slate/commit/c60020244b9d25094edb0ffcca8b49dead9b31dc) - Fixed a bug in `Editor.positions` which caused it to sometimes skip positions in text nodes that were segmented across inlines or marks.
