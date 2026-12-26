import { Editor, Path, PathRef, PointRef, RangeRef } from '..'
import { DirtyPathTree } from '../core/dirty-path-tree'

export const DIRTY_PATHS: WeakMap<Editor, Path[]> = new WeakMap()
export const DIRTY_PATH_KEYS: WeakMap<Editor, Set<string>> = new WeakMap()
export const DIRTY_PATH_TREES: WeakMap<Editor, DirtyPathTree> = new WeakMap()
export const DIRTY_PATH_TRANSFORMS: WeakMap<Editor, number> = new WeakMap()
export const FLUSHING: WeakMap<Editor, boolean> = new WeakMap()
export const NORMALIZING: WeakMap<Editor, boolean> = new WeakMap()
export const PATH_REFS: WeakMap<Editor, Set<PathRef>> = new WeakMap()
export const POINT_REFS: WeakMap<Editor, Set<PointRef>> = new WeakMap()
export const RANGE_REFS: WeakMap<Editor, Set<RangeRef>> = new WeakMap()
export const REMOTE_CHANGES: WeakMap<Editor, boolean> = new WeakMap()
