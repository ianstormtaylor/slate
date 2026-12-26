import {
  DIRTY_PATH_KEYS,
  DIRTY_PATH_TRANSFORMS,
  DIRTY_PATH_TREES,
  DIRTY_PATHS,
} from '../utils/weak-maps'
import { Path } from '../interfaces/path'
import { Editor } from '../interfaces/editor'
import { NodeOperation } from '../interfaces/operation'
import { canMovePath } from './can-move-path'
import {
  addDirtyPath,
  createDirtyPathTree,
  getPathsFromTree,
  transformDirtyPathTree,
} from './dirty-path-tree'

const SCAN_LIMIT = 8
const LIST_TRANSFORM_LIMIT = 8
const LIST_LENGTH_LIMIT = 32

export const setPendingDirtyPaths = (editor: Editor, dirtyPaths: Path[]) => {
  DIRTY_PATHS.set(editor, dirtyPaths)
  DIRTY_PATH_KEYS.delete(editor)
  DIRTY_PATH_TREES.delete(editor)
  DIRTY_PATH_TRANSFORMS.delete(editor)
}

export const getPendingDirtyPaths = (editor: Editor): Path[] => {
  const tree = DIRTY_PATH_TREES.get(editor)

  if (tree) {
    setPendingDirtyPaths(editor, getPathsFromTree(tree))
  }

  DIRTY_PATH_TRANSFORMS.delete(editor)
  return DIRTY_PATHS.get(editor) || []
}

/**
 * update editor dirty paths
 *
 * @param newDirtyPaths: Path[]; new dirty paths
 * @param operations: NodeOperation[]; operations that transform existing dirty paths
 */
export function updateDirtyPaths(
  editor: Editor,
  newDirtyPaths: Path[],
  operations: NodeOperation[] = []
) {
  let dirtyPaths = DIRTY_PATHS.get(editor) || []
  let dirtyPathKeys = DIRTY_PATH_KEYS.get(editor)
  let tree = DIRTY_PATH_TREES.get(editor)
  const transforms =
    dirtyPaths.length > LIST_LENGTH_LIMIT
      ? (DIRTY_PATH_TRANSFORMS.get(editor) || 0) + operations.length
      : 0

  if (!tree && transforms > LIST_TRANSFORM_LIMIT) {
    tree = createDirtyPathTree(dirtyPaths)
    setPendingDirtyPaths(editor, [])
    DIRTY_PATH_TREES.set(editor, tree)
  }

  if (tree) {
    for (const operation of operations) transformDirtyPathTree(tree, operation)
    for (const path of newDirtyPaths) addDirtyPath(tree, path)
    return
  }

  const add = (path: Path | null) => {
    if (path) {
      const key = path.join(',')

      if (!dirtyPathKeys!.has(key)) {
        dirtyPathKeys!.add(key)
        dirtyPaths.push(path)
      }
    }
  }

  if (operations.length) {
    DIRTY_PATH_TRANSFORMS.set(editor, transforms)
    const transform = (path: Path) =>
      operations.reduce<Path | null>(
        (p, op) => (p && canMovePath(op, p) ? Path.transform(p, op) : p),
        path
      )
    const transformed: Path[] = []
    let hasChanged = false

    for (const path of dirtyPaths) {
      const newPath = transform(path)
      hasChanged ||= newPath !== path

      if (newPath) {
        transformed.push(newPath)
      }
    }

    dirtyPaths = transformed

    if (hasChanged && operations.every(({ type }) => type !== 'merge_node')) {
      dirtyPathKeys = undefined
    } else if (hasChanged) {
      dirtyPaths = []
      dirtyPathKeys = new Set()
      transformed.forEach(add)
    }
  }

  if (
    !dirtyPathKeys &&
    (newDirtyPaths.length > SCAN_LIMIT ||
      (!operations.length && dirtyPaths.length > SCAN_LIMIT))
  ) {
    dirtyPathKeys = new Set(dirtyPaths.map(path => path.join(',')))
  }

  for (const path of newDirtyPaths) {
    if (dirtyPathKeys) {
      add(path)
    } else if (!dirtyPaths.some(dirtyPath => Path.equals(dirtyPath, path))) {
      dirtyPaths.push(path)
    }
  }

  DIRTY_PATHS.set(editor, dirtyPaths)

  if (dirtyPathKeys) {
    DIRTY_PATH_KEYS.set(editor, dirtyPathKeys)
  } else {
    DIRTY_PATH_KEYS.delete(editor)
  }
}
