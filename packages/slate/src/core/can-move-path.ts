import { NodeOperation } from '../interfaces/operation'
import { Path } from '../interfaces/path'

const isAtOrAfterSibling = (path: Path, sibling: Path) => {
  const last = sibling.length - 1
  return (
    path[last] >= sibling[last] &&
    sibling.every((n, i) => i === last || n === path[i])
  )
}

export const canMovePath = (op: NodeOperation, path: Path) =>
  isAtOrAfterSibling(path, op.path) ||
  (op.type === 'move_node' && isAtOrAfterSibling(path, op.newPath))
