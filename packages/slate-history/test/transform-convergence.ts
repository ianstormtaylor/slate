import assert from 'assert'
import {
  createEditor,
  Descendant,
  Editor,
  Element,
  Node,
  Operation,
  Path,
  Text,
  Transforms,
} from 'slate'
import { transformOperation, transformOperations } from '../src/rebase'

type Side = 'before' | 'after'

type Case = {
  name: string
  side: Side
  doc: Descendant[]
  a: Operation
  b: Operation
}

const opposite = (side: Side): Side => (side === 'after' ? 'before' : 'after')

const sortKeys = (value: unknown): unknown =>
  Array.isArray(value)
    ? value.map(sortKeys)
    : value && typeof value === 'object'
    ? Object.fromEntries(
        Object.keys(value)
          .sort()
          .map(key => [key, sortKeys((value as Record<string, unknown>)[key])])
      )
    : value

const canon = (value: unknown) => JSON.stringify(sortKeys(value))

const size = (node: Node) =>
  Text.isText(node)
    ? node.text.length
    : (node as { children: Node[] }).children.length

const ownProperties = (node: Node) => {
  const { text, children, ...rest } = node as unknown as Record<string, unknown>
  return rest
}

const checkPayload = (root: Node, op: Operation) => {
  const get = (path: Path) => {
    assert.ok(Node.has(root, path), `missing node at [${path}] for ${op.type}`)
    return Node.get(root, path)
  }
  if (op.type === 'remove_node') {
    assert.strictEqual(
      canon(get(op.path)),
      canon(op.node),
      'remove_node payload'
    )
  } else if (op.type === 'remove_text') {
    const node = get(op.path) as Text
    assert.strictEqual(
      node.text.slice(op.offset, op.offset + op.text.length),
      op.text,
      'remove_text payload'
    )
  } else if (op.type === 'split_node') {
    assert.ok(op.position <= size(get(op.path)), 'split_node position')
  } else if (op.type === 'merge_node') {
    const node = get(op.path)
    const previous = get(Path.previous(op.path))
    assert.strictEqual(op.position, size(previous), 'merge_node position')
    assert.strictEqual(
      canon(ownProperties(node)),
      canon(op.properties),
      'merge_node properties'
    )
  } else if (op.type === 'set_node') {
    const node = get(op.path) as unknown as Record<string, unknown>
    for (const key in op.properties) {
      assert.strictEqual(
        canon(node[key]),
        canon((op.properties as Record<string, unknown>)[key]),
        'set_node properties'
      )
    }
  }
}

const apply = (doc: Descendant[], ops: Operation[]) => {
  const editor = createEditor()
  editor.normalizeNode = () => {}
  editor.children = structuredClone(doc)
  for (const op of ops) {
    checkPayload(editor, op)
    editor.apply(structuredClone(op))
  }
  return editor.children
}

const converge = (
  doc: Descendant[],
  a: Operation,
  b: Operation,
  side: Side
) => {
  const aAfterB = transformOperation(a, b, side)
  const bAfterA = transformOperation(b, a, opposite(side))
  if (aAfterB === null || bAfterA === null) return
  const left = apply(doc, [a, ...bAfterA])
  const right = apply(doc, [b, ...aAfterB])
  assert.strictEqual(canon(left), canon(right))
  const undone = apply(apply(doc, [b]), [
    ...aAfterB,
    ...[...aAfterB].reverse().map(Operation.inverse),
  ])
  assert.strictEqual(canon(undone), canon(apply(doc, [b])))
}

const cases: Case[] = [
  {
    name: 'insert_node by split_node, after',
    side: 'after',
    doc: [
      { type: 'p', children: [{ text: 'ab' }] },
      { type: 'p', children: [{ text: 'cd' }] },
    ],
    a: { type: 'insert_node', path: [0, 0], node: { text: 'N', b: true } },
    b: { type: 'split_node', path: [0, 0], position: 0, properties: {} },
  },
  {
    name: 'insert_node by split_node, before',
    side: 'before',
    doc: [
      { type: 'p', children: [{ text: 'ab' }] },
      { type: 'p', children: [{ text: 'cd' }] },
    ],
    a: { type: 'insert_node', path: [0, 0], node: { text: 'N', b: true } },
    b: { type: 'split_node', path: [0, 0], position: 0, properties: {} },
  },
  {
    name: 'insert_node by move_node, before',
    side: 'before',
    doc: [
      { type: 'p', children: [{ text: 'ab' }] },
      { type: 'p', children: [{ text: 'cd' }] },
    ],
    a: { type: 'insert_node', path: [0, 0], node: { text: 'N', b: true } },
    b: { type: 'move_node', path: [0, 0], newPath: [0, 0] },
  },
  {
    name: 'insert_node by move_node, after',
    side: 'after',
    doc: [
      { type: 'p', children: [{ text: 'ab' }] },
      { type: 'p', children: [{ text: 'cd' }] },
    ],
    a: {
      type: 'insert_node',
      path: [1],
      node: { type: 'p', children: [{ text: 'N' }] },
    },
    b: { type: 'move_node', path: [0], newPath: [1] },
  },
  {
    name: 'insert_node by remove_node, after',
    side: 'after',
    doc: [
      { type: 'p', children: [{ text: 'ab' }] },
      { type: 'p', children: [{ text: 'cd' }] },
    ],
    a: { type: 'insert_node', path: [0, 0], node: { text: 'N', b: true } },
    b: {
      type: 'remove_node',
      path: [0],
      node: { type: 'p', children: [{ text: 'ab' }] },
    },
  },
  {
    name: 'insert_node by remove_node, before',
    side: 'before',
    doc: [
      { type: 'p', children: [{ text: 'ab' }] },
      { type: 'p', children: [{ text: 'cd' }] },
    ],
    a: { type: 'insert_node', path: [0, 0], node: { text: 'N', b: true } },
    b: {
      type: 'remove_node',
      path: [0],
      node: { type: 'p', children: [{ text: 'ab' }] },
    },
  },
  {
    name: 'remove_node by split_node, after',
    side: 'after',
    doc: [
      { type: 'p', children: [{ text: 'ab' }] },
      { type: 'p', children: [{ text: 'cd' }] },
    ],
    a: { type: 'remove_node', path: [0, 0], node: { text: 'ab' } },
    b: { type: 'split_node', path: [0, 0], position: 0, properties: {} },
  },
  {
    name: 'remove_node by split_node, before',
    side: 'before',
    doc: [
      { type: 'p', children: [{ text: 'ab' }] },
      { type: 'p', children: [{ text: 'cd' }] },
    ],
    a: { type: 'remove_node', path: [0, 0], node: { text: 'ab' } },
    b: { type: 'split_node', path: [0, 0], position: 0, properties: {} },
  },
  {
    name: 'remove_node by split_node, after (2)',
    side: 'after',
    doc: [
      { type: 'p', children: [{ text: 'ab' }] },
      { type: 'p', children: [{ text: 'cd' }] },
    ],
    a: { type: 'remove_node', path: [0, 0], node: { text: 'ab' } },
    b: { type: 'split_node', path: [0, 0], position: 1, properties: {} },
  },
  {
    name: 'remove_node by split_node, before (2)',
    side: 'before',
    doc: [
      { type: 'p', children: [{ text: 'ab' }] },
      { type: 'p', children: [{ text: 'cd' }] },
    ],
    a: { type: 'remove_node', path: [0, 0], node: { text: 'ab' } },
    b: { type: 'split_node', path: [0, 0], position: 1, properties: {} },
  },
  {
    name: 'remove_node by set_node, after',
    side: 'after',
    doc: [
      { type: 'p', children: [{ text: 'ab' }] },
      { type: 'p', children: [{ text: 'cd' }] },
    ],
    a: { type: 'remove_node', path: [0, 0], node: { text: 'ab' } },
    b: {
      type: 'set_node',
      path: [0, 0],
      properties: {},
      newProperties: { b: true },
    },
  },
  {
    name: 'remove_node by set_node, before',
    side: 'before',
    doc: [
      { type: 'p', children: [{ text: 'ab' }] },
      { type: 'p', children: [{ text: 'cd' }] },
    ],
    a: { type: 'remove_node', path: [0, 0], node: { text: 'ab' } },
    b: {
      type: 'set_node',
      path: [0, 0],
      properties: {},
      newProperties: { b: true },
    },
  },
  {
    name: 'remove_node by insert_text, after',
    side: 'after',
    doc: [
      { type: 'p', children: [{ text: 'ab' }] },
      { type: 'p', children: [{ text: 'cd' }] },
    ],
    a: { type: 'remove_node', path: [0, 0], node: { text: 'ab' } },
    b: { type: 'insert_text', path: [0, 0], offset: 0, text: 'X' },
  },
  {
    name: 'remove_node by insert_text, before',
    side: 'before',
    doc: [
      { type: 'p', children: [{ text: 'ab' }] },
      { type: 'p', children: [{ text: 'cd' }] },
    ],
    a: { type: 'remove_node', path: [0, 0], node: { text: 'ab' } },
    b: { type: 'insert_text', path: [0, 0], offset: 0, text: 'X' },
  },
  {
    name: 'remove_node by remove_text, after',
    side: 'after',
    doc: [
      { type: 'p', children: [{ text: 'ab' }] },
      { type: 'p', children: [{ text: 'cd' }] },
    ],
    a: { type: 'remove_node', path: [0, 0], node: { text: 'ab' } },
    b: { type: 'remove_text', path: [0, 0], offset: 0, text: 'a' },
  },
  {
    name: 'remove_node by remove_text, before',
    side: 'before',
    doc: [
      { type: 'p', children: [{ text: 'ab' }] },
      { type: 'p', children: [{ text: 'cd' }] },
    ],
    a: { type: 'remove_node', path: [0, 0], node: { text: 'ab' } },
    b: { type: 'remove_text', path: [0, 0], offset: 0, text: 'a' },
  },
  {
    name: 'remove_node by remove_node, after',
    side: 'after',
    doc: [
      { type: 'p', children: [{ text: 'ab' }] },
      { type: 'p', children: [{ text: 'cd' }] },
    ],
    a: {
      type: 'remove_node',
      path: [0],
      node: { type: 'p', children: [{ text: 'ab' }] },
    },
    b: { type: 'remove_node', path: [0, 0], node: { text: 'ab' } },
  },
  {
    name: 'remove_node by remove_node, before',
    side: 'before',
    doc: [
      { type: 'p', children: [{ text: 'ab' }] },
      { type: 'p', children: [{ text: 'cd' }] },
    ],
    a: {
      type: 'remove_node',
      path: [0],
      node: { type: 'p', children: [{ text: 'ab' }] },
    },
    b: { type: 'remove_node', path: [0, 0], node: { text: 'ab' } },
  },
  {
    name: 'remove_node by move_node, after',
    side: 'after',
    doc: [
      { type: 'p', children: [{ text: 'ab' }] },
      { type: 'p', children: [{ text: 'cd' }] },
    ],
    a: {
      type: 'remove_node',
      path: [0],
      node: { type: 'p', children: [{ text: 'ab' }] },
    },
    b: { type: 'move_node', path: [0, 0], newPath: [1, 0] },
  },
  {
    name: 'remove_node by move_node, before',
    side: 'before',
    doc: [
      { type: 'p', children: [{ text: 'ab' }] },
      { type: 'p', children: [{ text: 'cd' }] },
    ],
    a: {
      type: 'remove_node',
      path: [0],
      node: { type: 'p', children: [{ text: 'ab' }] },
    },
    b: { type: 'move_node', path: [0, 0], newPath: [1, 0] },
  },
  {
    name: 'split_node by set_node, after',
    side: 'after',
    doc: [
      { type: 'p', children: [{ text: 'ab' }] },
      { type: 'p', children: [{ text: 'cd' }] },
    ],
    a: { type: 'split_node', path: [0, 0], position: 0, properties: {} },
    b: {
      type: 'set_node',
      path: [0, 0],
      properties: {},
      newProperties: { b: true },
    },
  },
  {
    name: 'split_node by set_node, before',
    side: 'before',
    doc: [
      { type: 'p', children: [{ text: 'ab' }] },
      { type: 'p', children: [{ text: 'cd' }] },
    ],
    a: { type: 'split_node', path: [0, 0], position: 0, properties: {} },
    b: {
      type: 'set_node',
      path: [0, 0],
      properties: {},
      newProperties: { b: true },
    },
  },
  {
    name: 'split_node by move_node, after',
    side: 'after',
    doc: [
      { type: 'p', children: [{ text: 'ab' }] },
      { type: 'p', children: [{ text: 'cd' }] },
    ],
    a: { type: 'split_node', path: [0, 0], position: 0, properties: {} },
    b: { type: 'move_node', path: [0, 0], newPath: [1, 0] },
  },
  {
    name: 'split_node by move_node, before',
    side: 'before',
    doc: [
      { type: 'p', children: [{ text: 'ab' }] },
      { type: 'p', children: [{ text: 'cd' }] },
    ],
    a: { type: 'split_node', path: [0, 0], position: 0, properties: {} },
    b: { type: 'move_node', path: [0, 0], newPath: [1, 0] },
  },
  {
    name: 'split_node by split_node, after',
    side: 'after',
    doc: [
      { type: 'p', children: [{ text: 'ab' }] },
      { type: 'p', children: [{ text: 'cd' }] },
    ],
    a: {
      type: 'split_node',
      path: [0],
      position: 1,
      properties: { type: 'p' },
    },
    b: { type: 'split_node', path: [0, 0], position: 0, properties: {} },
  },
  {
    name: 'split_node by split_node, before',
    side: 'before',
    doc: [
      { type: 'p', children: [{ text: 'ab' }] },
      { type: 'p', children: [{ text: 'cd' }] },
    ],
    a: {
      type: 'split_node',
      path: [0],
      position: 1,
      properties: { type: 'p' },
    },
    b: { type: 'split_node', path: [0, 0], position: 0, properties: {} },
  },
  {
    name: 'set_node by set_node, after',
    side: 'after',
    doc: [
      { type: 'p', children: [{ text: 'ab' }] },
      { type: 'p', children: [{ text: 'cd' }] },
    ],
    a: {
      type: 'set_node',
      path: [0, 0],
      properties: {},
      newProperties: { b: true },
    },
    b: {
      type: 'set_node',
      path: [0, 0],
      properties: {},
      newProperties: { b: true },
    },
  },
  {
    name: 'move_node by move_node, after',
    side: 'after',
    doc: [
      { type: 'p', children: [{ text: 'ab' }] },
      { type: 'p', children: [{ text: 'cd' }] },
    ],
    a: { type: 'move_node', path: [0], newPath: [0] },
    b: { type: 'move_node', path: [0], newPath: [1] },
  },
  {
    name: 'move_node by move_node, before',
    side: 'before',
    doc: [
      { type: 'p', children: [{ text: 'ab' }] },
      { type: 'p', children: [{ text: 'cd' }] },
    ],
    a: { type: 'move_node', path: [0], newPath: [0] },
    b: { type: 'move_node', path: [0], newPath: [1] },
  },
  {
    name: 'move_node by remove_node, after',
    side: 'after',
    doc: [
      { type: 'p', children: [{ text: 'ab' }] },
      { type: 'p', children: [{ text: 'cd' }] },
    ],
    a: { type: 'move_node', path: [0], newPath: [1] },
    b: {
      type: 'remove_node',
      path: [1],
      node: { type: 'p', children: [{ text: 'cd' }] },
    },
  },
  {
    name: 'move_node by remove_node, before',
    side: 'before',
    doc: [
      { type: 'p', children: [{ text: 'ab' }] },
      { type: 'p', children: [{ text: 'cd' }] },
    ],
    a: { type: 'move_node', path: [0], newPath: [1] },
    b: {
      type: 'remove_node',
      path: [1],
      node: { type: 'p', children: [{ text: 'cd' }] },
    },
  },
  {
    name: 'move_node by move_node, after (2)',
    side: 'after',
    doc: [
      { type: 'p', children: [{ text: 'ab' }] },
      { type: 'p', children: [{ text: 'cd' }] },
    ],
    a: { type: 'move_node', path: [0], newPath: [1] },
    b: { type: 'move_node', path: [1], newPath: [0] },
  },
  {
    name: 'move_node by move_node, before (2)',
    side: 'before',
    doc: [
      { type: 'p', children: [{ text: 'ab' }] },
      { type: 'p', children: [{ text: 'cd' }] },
    ],
    a: { type: 'move_node', path: [0], newPath: [1] },
    b: { type: 'move_node', path: [1], newPath: [0] },
  },
  {
    name: 'insert_text by split_node, before',
    side: 'before',
    doc: [
      { type: 'p', children: [{ text: 'ab' }] },
      { type: 'p', children: [{ text: 'cd' }] },
    ],
    a: { type: 'insert_text', path: [0, 0], offset: 0, text: 'X' },
    b: { type: 'split_node', path: [0, 0], position: 0, properties: {} },
  },
  {
    name: 'merge_node by set_node, after',
    side: 'after',
    doc: [
      { type: 'p', children: [{ text: 'ab' }] },
      { type: 'p', children: [{ text: 'cd' }] },
    ],
    a: {
      type: 'merge_node',
      path: [1],
      position: 1,
      properties: { type: 'p' },
    },
    b: {
      type: 'set_node',
      path: [1],
      properties: { type: 'p' },
      newProperties: { type: 'h' },
    },
  },
  {
    name: 'merge_node by set_node, before',
    side: 'before',
    doc: [
      { type: 'p', children: [{ text: 'ab' }] },
      { type: 'p', children: [{ text: 'cd' }] },
    ],
    a: {
      type: 'merge_node',
      path: [1],
      position: 1,
      properties: { type: 'p' },
    },
    b: {
      type: 'set_node',
      path: [1],
      properties: { type: 'p' },
      newProperties: { type: 'h' },
    },
  },
  {
    name: 'merge_node by move_node, after',
    side: 'after',
    doc: [
      { type: 'p', children: [{ text: 'ab' }] },
      { type: 'p', children: [{ text: 'cd' }] },
    ],
    a: {
      type: 'merge_node',
      path: [1],
      position: 1,
      properties: { type: 'p' },
    },
    b: { type: 'move_node', path: [1], newPath: [1] },
  },
  {
    name: 'merge_node by move_node, before',
    side: 'before',
    doc: [
      { type: 'p', children: [{ text: 'ab' }] },
      { type: 'p', children: [{ text: 'cd' }] },
    ],
    a: {
      type: 'merge_node',
      path: [1],
      position: 1,
      properties: { type: 'p' },
    },
    b: { type: 'move_node', path: [1], newPath: [1] },
  },
  {
    name: 'move_node by remove_node, after (2)',
    side: 'after',
    doc: [
      { type: 'p', children: [{ text: 'ab' }] },
      { type: 'p', children: [{ text: 'cd' }] },
      { type: 'p', children: [{ text: 'ef' }] },
    ],
    a: { type: 'move_node', path: [0], newPath: [1] },
    b: {
      type: 'remove_node',
      path: [1],
      node: { type: 'p', children: [{ text: 'cd' }] },
    },
  },
  {
    name: 'move_node by remove_node, before (2)',
    side: 'before',
    doc: [
      { type: 'p', children: [{ text: 'ab' }] },
      { type: 'p', children: [{ text: 'cd' }] },
      { type: 'p', children: [{ text: 'ef' }] },
    ],
    a: { type: 'move_node', path: [0], newPath: [1] },
    b: {
      type: 'remove_node',
      path: [1],
      node: { type: 'p', children: [{ text: 'cd' }] },
    },
  },
  {
    name: 'merge_node by move_node, after (2)',
    side: 'after',
    doc: [
      { type: 'p', children: [{ text: 'ab' }] },
      { type: 'p', children: [{ text: 'cd' }] },
      { type: 'p', children: [{ text: 'ef' }] },
    ],
    a: {
      type: 'merge_node',
      path: [1],
      position: 1,
      properties: { type: 'p' },
    },
    b: { type: 'move_node', path: [1], newPath: [1] },
  },
  {
    name: 'merge_node by move_node, before (2)',
    side: 'before',
    doc: [
      { type: 'p', children: [{ text: 'ab' }] },
      { type: 'p', children: [{ text: 'cd' }] },
      { type: 'p', children: [{ text: 'ef' }] },
    ],
    a: {
      type: 'merge_node',
      path: [1],
      position: 1,
      properties: { type: 'p' },
    },
    b: { type: 'move_node', path: [1], newPath: [1] },
  },
  {
    name: 'merge_node by set_node, after (2)',
    side: 'after',
    doc: [
      { type: 'p', children: [{ text: 'ab' }, { text: 'cd', b: true }] },
      { type: 'p', children: [{ text: 'ef' }] },
    ],
    a: {
      type: 'merge_node',
      path: [0, 1],
      position: 2,
      properties: { b: true },
    },
    b: {
      type: 'set_node',
      path: [0, 1],
      properties: { b: true },
      newProperties: {},
    },
  },
  {
    name: 'merge_node by set_node, before (2)',
    side: 'before',
    doc: [
      { type: 'p', children: [{ text: 'ab' }, { text: 'cd', b: true }] },
      { type: 'p', children: [{ text: 'ef' }] },
    ],
    a: {
      type: 'merge_node',
      path: [0, 1],
      position: 2,
      properties: { b: true },
    },
    b: {
      type: 'set_node',
      path: [0, 1],
      properties: { b: true },
      newProperties: {},
    },
  },
  {
    name: 'move_node by merge_node, after',
    side: 'after',
    doc: [
      { type: 'p', children: [{ text: 'a' }] },
      {
        type: 'q',
        children: [
          { type: 'p', children: [{ text: 'b' }] },
          { type: 'p', children: [{ text: 'c' }] },
        ],
      },
      { type: 'p', children: [{ text: 'd' }] },
    ],
    a: { type: 'move_node', path: [0], newPath: [1, 0] },
    b: {
      type: 'merge_node',
      path: [2],
      position: 2,
      properties: { type: 'p' },
    },
  },
  {
    name: 'move_node by merge_node, before',
    side: 'before',
    doc: [
      { type: 'p', children: [{ text: 'a' }] },
      {
        type: 'q',
        children: [
          { type: 'p', children: [{ text: 'b' }] },
          { type: 'p', children: [{ text: 'c' }] },
        ],
      },
      { type: 'p', children: [{ text: 'd' }] },
    ],
    a: { type: 'move_node', path: [0], newPath: [1, 0] },
    b: {
      type: 'merge_node',
      path: [2],
      position: 2,
      properties: { type: 'p' },
    },
  },
  {
    name: 'insert_node by move_node, before (2)',
    side: 'before',
    doc: [
      { type: 'p', children: [{ text: 'ab' }] },
      { type: 'p', children: [{ text: 'cd' }] },
    ],
    a: { type: 'insert_node', path: [0, 0], node: { text: 'N', b: true } },
    b: { type: 'move_node', path: [1, 0], newPath: [0, 0] },
  },
  {
    name: 'move_node by insert_node, after',
    side: 'after',
    doc: [
      { type: 'p', children: [{ text: 'ab' }] },
      { type: 'p', children: [{ text: 'cd' }] },
    ],
    a: { type: 'move_node', path: [0, 0], newPath: [1, 0] },
    b: { type: 'insert_node', path: [1, 0], node: { text: 'N', b: true } },
  },
  {
    name: 'move_node by move_node, after (3)',
    side: 'after',
    doc: [
      { type: 'p', children: [{ text: 'ab' }, { text: 'cd', b: true }] },
      { type: 'p', children: [{ text: 'ef' }] },
    ],
    a: { type: 'move_node', path: [0, 0], newPath: [0, 1] },
    b: { type: 'move_node', path: [0, 0], newPath: [1, 0] },
  },
  {
    name: 'move_node by move_node, before (3)',
    side: 'before',
    doc: [
      { type: 'p', children: [{ text: 'ab' }, { text: 'cd', b: true }] },
      { type: 'p', children: [{ text: 'ef' }] },
    ],
    a: { type: 'move_node', path: [0, 0], newPath: [0, 1] },
    b: { type: 'move_node', path: [0, 0], newPath: [1, 0] },
  },
  {
    name: 'move_node by merge_node, after (2)',
    side: 'after',
    doc: [
      { type: 'p', children: [{ text: 'ab' }] },
      { type: 'p', children: [{ text: 'cd' }] },
      { type: 'p', children: [{ text: 'ef' }] },
    ],
    a: { type: 'move_node', path: [0], newPath: [2] },
    b: {
      type: 'merge_node',
      path: [2],
      position: 1,
      properties: { type: 'p' },
    },
  },
  {
    name: 'move_node by merge_node, before (2)',
    side: 'before',
    doc: [
      { type: 'p', children: [{ text: 'ab' }] },
      { type: 'p', children: [{ text: 'cd' }] },
      { type: 'p', children: [{ text: 'ef' }] },
    ],
    a: { type: 'move_node', path: [0], newPath: [2] },
    b: {
      type: 'merge_node',
      path: [2],
      position: 1,
      properties: { type: 'p' },
    },
  },
  {
    name: 'insert_node at an element split point, before',
    side: 'before',
    doc: [
      { type: 'p', children: [{ text: 'ab' }] },
      { type: 'p', children: [{ text: 'cd' }] },
    ],
    a: { type: 'insert_node', path: [0, 0], node: { text: 'N', bold: true } },
    b: {
      type: 'split_node',
      path: [0],
      position: 0,
      properties: { type: 'p' },
    },
  },
  {
    name: 'split_node by a move into the split point, after',
    side: 'after',
    doc: [
      { type: 'p', children: [{ text: 'ab' }] },
      { type: 'p', children: [{ text: 'cd' }] },
    ],
    a: {
      type: 'split_node',
      path: [0],
      position: 0,
      properties: { type: 'p' },
    },
    b: { type: 'move_node', path: [1, 0], newPath: [0, 0] },
  },
  {
    name: 'move_node into an element split point, before',
    side: 'before',
    doc: [
      { type: 'p', children: [{ text: 'ab' }] },
      { type: 'p', children: [{ text: 'cd' }] },
    ],
    a: { type: 'move_node', path: [0, 0], newPath: [1, 0] },
    b: {
      type: 'split_node',
      path: [1],
      position: 0,
      properties: { type: 'p' },
    },
  },
  {
    name: 'set_node by set_node with different values, after',
    side: 'after',
    doc: [{ type: 'p', children: [{ text: 'ab' }] }],
    a: {
      type: 'set_node',
      path: [0],
      properties: { type: 'p' },
      newProperties: { type: 'h' },
    },
    b: {
      type: 'set_node',
      path: [0],
      properties: { type: 'p' },
      newProperties: { type: 'quote' },
    },
  },
  {
    name: 'set_node by set_node with different values, before',
    side: 'before',
    doc: [{ type: 'p', children: [{ text: 'ab' }] }],
    a: {
      type: 'set_node',
      path: [0],
      properties: { type: 'p' },
      newProperties: { type: 'h' },
    },
    b: {
      type: 'set_node',
      path: [0],
      properties: { type: 'p' },
      newProperties: { type: 'quote' },
    },
  },
]

const paragraphs = (...texts: string[]): Descendant[] =>
  texts.map(text => ({ type: 'p', children: [{ text }] }))

const both = (
  name: string,
  doc: Descendant[],
  a: Operation,
  b: Operation
): Case[] => [
  { name: `${name}, after`, side: 'after', doc, a, b },
  { name: `${name}, before`, side: 'before', doc, a, b },
]

const quoteDoc: Descendant[] = [
  { type: 'p', children: [{ text: 'a' }] },
  { type: 'quote', children: [{ type: 'p', children: [{ text: 'b' }] }] },
  { type: 'p', children: [{ text: 'c' }] },
]

const splitDoc: Descendant[] = [
  { type: 'p', children: [{ text: 'ab' }] },
  { type: 'p', children: [{ text: 'c' }, { text: 'd', bold: true }] },
]

const keptCases: Case[] = [
  ...both(
    'move_node into a subtree removed by remove_node',
    quoteDoc,
    { type: 'move_node', path: [2], newPath: [1, 1] },
    {
      type: 'remove_node',
      path: [1],
      node: {
        type: 'quote',
        children: [{ type: 'p', children: [{ text: 'b' }] }],
      },
    }
  ),
  ...both(
    'remove_node of a subtree a move_node went into',
    quoteDoc,
    {
      type: 'remove_node',
      path: [1],
      node: {
        type: 'quote',
        children: [{ type: 'p', children: [{ text: 'b' }] }],
      },
    },
    { type: 'move_node', path: [0], newPath: [1, 1] }
  ),
  ...both(
    'merge_node by split_node of the same node',
    splitDoc,
    { type: 'merge_node', path: [1], position: 1, properties: { type: 'p' } },
    { type: 'split_node', path: [1], position: 1, properties: { type: 'p' } }
  ),
  ...both(
    'merge_node by remove_node of the previous sibling',
    paragraphs('ab', 'cd'),
    { type: 'merge_node', path: [1], position: 1, properties: { type: 'p' } },
    { type: 'remove_node', path: [0], node: paragraphs('ab')[0] }
  ),
  ...both(
    'merge_node by remove_node of the merged node',
    paragraphs('ab', 'cd'),
    { type: 'merge_node', path: [1], position: 1, properties: { type: 'p' } },
    { type: 'remove_node', path: [1], node: paragraphs('cd')[0] }
  ),
  ...both(
    'merge_node by the same merge_node',
    paragraphs('ab', 'cd'),
    { type: 'merge_node', path: [1], position: 1, properties: { type: 'p' } },
    { type: 'merge_node', path: [1], position: 1, properties: { type: 'p' } }
  ),
]

describe('keeping operations that used to be dropped', () => {
  for (const { name, side, doc, a, b } of keptCases) {
    it(`keeps and converges for ${name}`, () => {
      assert.notStrictEqual(transformOperation(a, b, side), null)
      assert.notStrictEqual(transformOperation(b, a, opposite(side)), null)
      converge(doc, a, b, side)
    })
  }
})

describe('transforming two operations against each other', () => {
  for (const { name, side, doc, a, b } of cases) {
    it(`converges for ${name}`, () => converge(doc, a, b, side))
  }
})

const random = (seed: number) => () => {
  seed = (seed * 1103515245 + 12345) % 2147483648
  return seed / 2147483648
}

const paragraph = (...leaves: Text[]): Descendant => ({
  type: 'p',
  children: leaves,
})

const documents: Descendant[][] = [
  [paragraph({ text: 'ab' }), paragraph({ text: 'cd' })],
  [
    paragraph({ text: 'ab' }, { text: 'cd', bold: true }),
    paragraph({ text: 'ef' }),
  ],
  [
    {
      type: 'quote',
      children: [paragraph({ text: 'ab' }), paragraph({ text: 'cd' })],
    },
    paragraph({ text: 'ef' }),
  ],
  [
    paragraph({ text: 'a' }),
    {
      type: 'quote',
      children: [paragraph({ text: 'b' }), paragraph({ text: 'c' })],
    },
    paragraph({ text: 'd' }),
  ],
]

const record = (
  doc: Descendant[],
  next: () => number,
  change: (editor: Editor, next: () => number) => void
) => {
  const editor = createEditor()
  editor.children = structuredClone(doc)
  change(editor, next)
  return editor.operations.filter(op => op.type !== 'set_selection')
}

const pick = <T>(next: () => number, items: T[]) =>
  items[Math.floor(next() * items.length)]

const point = (editor: Editor, next: () => number) => {
  const [text, path] = pick(next, [...Node.texts(editor)])
  return { path, offset: Math.floor(next() * (text.text.length + 1)) }
}

const blockPath = (editor: Editor, next: () => number) =>
  pick(
    next,
    [...Node.elements(editor)].map(([, path]) => path)
  )

const changes: ((editor: Editor, next: () => number) => void)[] = [
  (editor, next) =>
    Transforms.insertText(editor, 'X', { at: point(editor, next) }),
  (editor, next) =>
    Transforms.delete(editor, {
      at: { anchor: point(editor, next), focus: point(editor, next) },
    }),
  (editor, next) =>
    Transforms.splitNodes(editor, { at: point(editor, next), always: true }),
  (editor, next) =>
    Transforms.setNodes(
      editor,
      { bold: next() < 0.5 ? true : undefined },
      { at: point(editor, next), match: Text.isText, split: true }
    ),
  (editor, next) =>
    Transforms.setNodes(
      editor,
      { type: next() < 0.5 ? 'h' : 'p' },
      { at: blockPath(editor, next) }
    ),
  (editor, next) =>
    Transforms.insertNodes(editor, paragraph({ text: 'N' }), {
      at: [Math.floor(next() * (editor.children.length + 1))],
    }),
  (editor, next) => {
    if (editor.children.length > 1) {
      Transforms.removeNodes(editor, {
        at: [Math.floor(next() * editor.children.length)],
      })
    }
  },
  (editor, next) => {
    const count = editor.children.length
    Transforms.moveNodes(editor, {
      at: [Math.floor(next() * count)],
      to: [Math.floor(next() * count)],
    })
  },
  (editor, next) => {
    const count = editor.children.length
    if (count > 1) {
      Transforms.mergeNodes(editor, {
        at: [1 + Math.floor(next() * (count - 1))],
      })
    }
  },
  (editor, next) =>
    Transforms.wrapNodes(
      editor,
      { type: 'quote', children: [] },
      { at: [Math.floor(next() * editor.children.length)] }
    ),
  (editor, next) =>
    Transforms.unwrapNodes(editor, {
      at: [Math.floor(next() * editor.children.length)],
      match: node => Element.isElement(node) && node.type === 'quote',
    }),
]

describe('transforming two recorded changes against each other', () => {
  for (let seed = 1; seed <= 200; seed++) {
    it(`converges, seed ${seed}`, () => {
      const next = random(seed)
      const doc = pick(next, documents)
      const changeA = pick(next, changes)
      const changeB = pick(next, changes)
      let a: Operation[]
      let b: Operation[]
      try {
        a = record(doc, next, changeA)
        b = record(doc, next, changeB)
      } catch {
        return
      }
      const side = next() < 0.5 ? 'after' : 'before'
      const result = transformOperations(a, b, side)
      if (result === null) return
      const [aAfterB, bAfterA] = result
      assert.strictEqual(
        canon(apply(doc, [...a, ...bAfterA])),
        canon(apply(doc, [...b, ...aAfterB]))
      )
    })
  }
})
