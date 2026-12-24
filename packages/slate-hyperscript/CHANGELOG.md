# slate-hyperscript

## 0.148.1

### Patch Changes

- [#6449](https://github.com/ianstormtaylor/slate/pull/6449) [`b27b09c`](https://github.com/ianstormtaylor/slate/commit/b27b09cea5e9f8e42b962475946a14b4bf86fb51) Thanks [@imharjot](https://github.com/imharjot)! - Render a `0` child as text instead of dropping it, matching other numbers.

## 0.138.3

### Patch Changes

- [#6290](https://github.com/ianstormtaylor/slate/pull/6290) [`ee31c77`](https://github.com/ianstormtaylor/slate/commit/ee31c77683d78ed65a1055099965d418c306d87b) Thanks [@dylans](https://github.com/dylans)! - Accept `undefined` explicitly in the optional `Editable`, `Slate`, `useSelected` and `createHyperscript` options, so their published types stay compatible with `exactOptionalPropertyTypes` after the TypeScript 6 upgrade.

## 0.133.3

### Patch Changes

- [#6212](https://github.com/ianstormtaylor/slate/pull/6212) [`e86bcd3`](https://github.com/ianstormtaylor/slate/commit/e86bcd3f30e4f6fed6937ebd78599ebdbaf033a0) Thanks [@dylans](https://github.com/dylans)! - Strip Babel's `__self` and `__source` development metadata from hyperscript attributes so generated documents remain serializable and do not contain local source paths.

## 0.129.1

### Patch Changes

- [#6152](https://github.com/ianstormtaylor/slate/pull/6152) [`fde516b`](https://github.com/ianstormtaylor/slate/commit/fde516bca389d92f9c6fb99a65ba00fef85f9e6b) Thanks [@dylans](https://github.com/dylans)! - Type the tags added through `createHyperscript`'s `elements` and `creators` options, so `h('item')` for a custom shorthand type-checks instead of failing with TS2345.

## 0.127.0

### Minor Changes

- [#6103](https://github.com/ianstormtaylor/slate/pull/6103) [`0e798d36`](https://github.com/ianstormtaylor/slate/commit/0e798d363fb593f5f2ac245b6f4b6d982e2784b8) Thanks [@12joan](https://github.com/12joan)! - Add support for JSX components (the `slate-hyperscript` equivalent of React components)

### Patch Changes

- [#6102](https://github.com/ianstormtaylor/slate/pull/6102) [`45a16ee5`](https://github.com/ianstormtaylor/slate/commit/45a16ee53fa7c54a551c755cb96af5cb39eb868d) Thanks [@12joan](https://github.com/12joan)! - Convert numbers to strings and ignore booleans, consistent with React JSX

## 0.125.0

### Minor Changes

- [#6065](https://github.com/ianstormtaylor/slate/pull/6065) [`cf5b3520`](https://github.com/ianstormtaylor/slate/commit/cf5b3520320d1b4ee3ad880041a7fdad43256e05) Thanks [@12joan](https://github.com/12joan)! - - Introduced new `HyperscriptPointRef` and `HyperscriptRangeRef` classes.
  - A `HyperscriptPointRef` can passed to the `ref` prop of the new `<point />` tag to store any arbitrary point in the editor.
  - To access the point, call the `point()` method on the `HyperscriptPointRef` instance.
  - A `HyperscriptRangeRef` can be passed to the `ref` prop of an `<anchor />` or `<focus />` tag to construct an arbitrary range.
  - `<anchor />` and `<focus />` tags used in this manner do not affect `editor.selection`.
  - To access the range, call the `range()` method on the `HyperscriptRangeRef` instance.

## 0.115.0

### Patch Changes

- [#5862](https://github.com/ianstormtaylor/slate/pull/5862) [`98b115b7`](https://github.com/ianstormtaylor/slate/commit/98b115b7e1ce8a9bfec57f80bcb9a4e11152eca5) Thanks [@12joan](https://github.com/12joan)! - Increase minimum `slate` version to `0.114.3`

- [#5859](https://github.com/ianstormtaylor/slate/pull/5859) [`72532fd2`](https://github.com/ianstormtaylor/slate/commit/72532fd2d7be594251ea26fefb5c1ce8337b76ed) Thanks [@12joan](https://github.com/12joan)! - Optimize `isElement`, `isText`, `isNodeList` and `isEditor` by removing dependency on `is-plain-object` and by performing shallow checks by default. To perform a full check, including all descendants, pass the `{ deep: true }` option to `isElement`, `isNodeList` or `isEditor`.

## 0.100.0

### Minor Changes

- [#5528](https://github.com/ianstormtaylor/slate/pull/5528) [`c4c14882`](https://github.com/ianstormtaylor/slate/commit/c4c14882edf13828f6583a88e50754ce63583bd7) Thanks [@dylans](https://github.com/dylans)! - Update dependencies to React 18, Node 20, TS 5.2, etc.

## 0.81.3

### Patch Changes

- [#5042](https://github.com/ianstormtaylor/slate/pull/5042) [`11a93e65`](https://github.com/ianstormtaylor/slate/commit/11a93e65de4b197a43777e575caf13d7a05d5dc9) Thanks [@bryanph](https://github.com/bryanph)! - Upgrade next.js and source-map-loader packages

## 0.77.0

### Patch Changes

- [#4932](https://github.com/ianstormtaylor/slate/pull/4932) [`1ff6e690`](https://github.com/ianstormtaylor/slate/commit/1ff6e6909353a2e8088dcc8c2bacad15381652a4) Thanks [@e1himself](https://github.com/e1himself)! - Export `createText` creator from `slate-hyperscript` package

## 0.67.0

### Patch Changes

- [#4555](https://github.com/ianstormtaylor/slate/pull/4555) [`c29eea02`](https://github.com/ianstormtaylor/slate/commit/c29eea022ec943f0c63278e9058fe1267f7dff01) Thanks [@bryanph](https://github.com/bryanph)! - createEditor is now exported from slate-hyperscript, making it easier to set up custom editor tests

  For example:

  ```
  const jsx = createHyperscript({
    creators: {
      editor: createEditor(aFunctionThatReturnsAnEditorObject)
    },
    elements: {
      block: { type: 'block' },
      inline: { type: 'inline' }
    }
  })
  ```

## 0.66.0

### Patch Changes

- [#4500](https://github.com/ianstormtaylor/slate/pull/4500) [`50bb3d7e`](https://github.com/ianstormtaylor/slate/commit/50bb3d7e32d640957018831526235ca656963f1d) Thanks [@tubbo](https://github.com/tubbo)! - Upgrade `is-plain-object` to v5.0.0

## 0.62.0

### Minor Changes

- [#4154](https://github.com/ianstormtaylor/slate/pull/4154) [`7283c51f`](https://github.com/ianstormtaylor/slate/commit/7283c51feb83cb8522bc16efce09bb01c29400b9) Thanks [@ianstormtaylor](https://github.com/ianstormtaylor)! - **Start using [🦋 Changesets](https://github.com/atlassian/changesets) to manage releases.** Going forward, whenever a pull request is made that fixes or adds functionality to Slate, it will need to be accompanied by a changset Markdown file describing the change. These files will be automatically used in the release process when bump the versions of Slate and compiling the changelog.
