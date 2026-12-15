import { Descendant, Editor, Path, PathRef, PointRef, RangeRef } from '..'

export const DEFAULT_IS_INLINE = new WeakSet<Editor['isInline']>()
// A successful root check can be carried across immutable text edits. Mark
// only those derived arrays as skippable, not arbitrary normalizeNode calls.
export const BLOCK_ROOTS = new WeakMap<Descendant[], 'checked' | 'text'>()
export const DIRTY_PATHS: WeakMap<Editor, Path[]> = new WeakMap()
export const DIRTY_PATH_KEYS: WeakMap<Editor, Set<string>> = new WeakMap()
export const FLUSHING: WeakMap<Editor, boolean> = new WeakMap()
export const NORMALIZING: WeakMap<Editor, boolean> = new WeakMap()
export const PATH_REFS: WeakMap<Editor, Set<PathRef>> = new WeakMap()
export const POINT_REFS: WeakMap<Editor, Set<PointRef>> = new WeakMap()
export const RANGE_REFS: WeakMap<Editor, Set<RangeRef>> = new WeakMap()
export const REMOTE_CHANGES: WeakMap<Editor, boolean> = new WeakMap()
