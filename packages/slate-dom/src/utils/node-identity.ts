import { Node } from 'slate'
import { NODE_TO_PARENT } from './weak-maps'

const INSERTED_NODES: WeakSet<Node> = new WeakSet()

// `seen` finds an object that is used more than once inside the node itself.
const isNodeInUse = (node: Node, seen: Set<Node> = new Set()): boolean => {
  if (NODE_TO_PARENT.has(node) || INSERTED_NODES.has(node) || seen.has(node)) {
    return true
  }

  seen.add(node)
  return (
    Node.isElement(node) &&
    node.children.some(child => isNodeInUse(child, seen))
  )
}

const copyNode = <N extends Node>(node: N): N =>
  Node.isElement(node)
    ? { ...node, children: node.children.map(copyNode) }
    : { ...node }

const markInserted = (node: Node) => {
  INSERTED_NODES.add(node)

  if (Node.isElement(node)) {
    node.children.forEach(markInserted)
  }
}

export const copyNodeInUse = <N extends Node>(node: N): N => {
  const prepared = isNodeInUse(node) ? copyNode(node) : node
  markInserted(prepared)
  return prepared
}
