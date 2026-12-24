import { Operation } from '../interfaces/operation'
import { Path } from '../interfaces/path'

type DirtyNode = {
  index: number
  order: number
  children: DirtyNode[]
}

export type DirtyPathTree = {
  root: DirtyNode
  nextOrder: number
}

const createNode = (index: number): DirtyNode => ({
  index,
  order: Infinity,
  children: [],
})

const findPosition = (children: DirtyNode[], index: number) => {
  let start = 0
  let end = children.length

  while (start < end) {
    const middle = (start + end) >> 1

    if (children[middle].index < index) {
      start = middle + 1
    } else {
      end = middle
    }
  }

  return start
}

const findNode = (root: DirtyNode, path: Path): DirtyNode | undefined => {
  let node: DirtyNode | undefined = root

  for (const index of path) {
    node = node.children[findPosition(node.children, index)]
    if (node?.index !== index) return undefined
  }

  return node
}

const ensureNode = (root: DirtyNode, path: Path) => {
  let node = root

  for (const index of path) {
    const position = findPosition(node.children, index)

    if (node.children[position]?.index !== index) {
      node.children.splice(position, 0, createNode(index))
    }

    node = node.children[position]
  }

  return node
}

const shiftFrom = (children: DirtyNode[], position: number, by: number) => {
  for (let i = position; i < children.length; i++) {
    children[i].index += by
  }
}

const insertAt = ({ children }: DirtyNode, index: number, node?: DirtyNode) => {
  const position = findPosition(children, index)
  shiftFrom(children, position, 1)

  if (node) {
    node.index = index
    children.splice(position, 0, node)
  }
}

const removeAt = ({ children }: DirtyNode, index: number) => {
  const position = findPosition(children, index)
  const [node] =
    children[position]?.index === index ? children.splice(position, 1) : []
  shiftFrom(children, position, -1)
  return node
}

const mergeInto = (parent: DirtyNode, node: DirtyNode) => {
  const position = findPosition(parent.children, node.index)
  const existing = parent.children[position]

  if (existing?.index === node.index) {
    existing.order = Math.min(existing.order, node.order)
    node.children.forEach(child => mergeInto(existing, child))
  } else {
    parent.children.splice(position, 0, node)
  }
}

export const addDirtyPath = (tree: DirtyPathTree, path: Path) => {
  const node = ensureNode(tree.root, path)

  if (node.order === Infinity) {
    node.order = tree.nextOrder++
  }
}

export const createDirtyPathTree = (paths: Path[]) => {
  const tree: DirtyPathTree = { root: createNode(0), nextOrder: 0 }
  paths.forEach(path => addDirtyPath(tree, path))
  return tree
}

export const transformDirtyPathTree = (
  { root }: DirtyPathTree,
  operation: Operation
) => {
  if (!Path.operationCanTransformPath(operation)) return

  const { path } = operation
  const parent = findNode(root, Path.parent(path))
  const index = path[path.length - 1]

  if (operation.type === 'move_node') {
    if (Path.equals(path, operation.newPath)) return

    const newPath = Path.transform(path, operation)!
    const node = parent && removeAt(parent, index)
    const newParentPath = Path.parent(newPath)
    const newParent = node
      ? ensureNode(root, newParentPath)
      : findNode(root, newParentPath)

    if (newParent) insertAt(newParent, newPath[newPath.length - 1], node)
    return
  }

  if (!parent) return

  switch (operation.type) {
    case 'insert_node': {
      insertAt(parent, index)
      break
    }

    case 'remove_node': {
      removeAt(parent, index)
      break
    }

    case 'merge_node': {
      const node = removeAt(parent, index)

      if (node) {
        node.index = index - 1
        shiftFrom(node.children, 0, operation.position)
        mergeInto(parent, node)
      }

      break
    }

    case 'split_node': {
      const node = findNode(parent, [index])
      const nextNode = node && createNode(index + 1)

      if (nextNode) {
        const { position } = operation
        nextNode.order = node.order
        node.order = Infinity
        nextNode.children = node.children.splice(
          findPosition(node.children, position)
        )
        shiftFrom(nextNode.children, 0, -position)
      }

      insertAt(parent, index + 1, nextNode)
      break
    }
  }
}

export const getPathsFromTree = ({ root }: DirtyPathTree) => {
  const entries: { order: number; path: Path }[] = []

  const visit = ({ order, children }: DirtyNode, path: Path) => {
    if (order !== Infinity) entries.push({ order, path })
    for (const child of children) visit(child, path.concat(child.index))
  }

  visit(root, [])
  return entries.sort((a, b) => a.order - b.order).map(({ path }) => path)
}
