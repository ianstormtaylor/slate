import { DIRTY_PATH_KEYS, DIRTY_PATHS } from '../utils/weak-maps'
import { Path } from '../interfaces/path'
import { Editor } from '../interfaces/editor'

const SCAN_LIMIT = 8

/**
 * update editor dirty paths
 *
 * @param newDirtyPaths: Path[]; new dirty paths
 * @param transform: (p: Path) => Path | null; how to transform existing dirty paths
 */
export function updateDirtyPaths(
  editor: Editor,
  newDirtyPaths: Path[],
  transform?: (p: Path) => Path | null,
  distinct = false
) {
  let dirtyPaths = DIRTY_PATHS.get(editor) || []
  let dirtyPathKeys = DIRTY_PATH_KEYS.get(editor)

  const add = (path: Path | null) => {
    if (path) {
      const key = path.join(',')

      if (!dirtyPathKeys!.has(key)) {
        dirtyPathKeys!.add(key)
        dirtyPaths.push(path)
      }
    }
  }

  if (transform) {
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

    if (hasChanged && distinct) {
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
      (!transform && dirtyPaths.length > SCAN_LIMIT))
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
