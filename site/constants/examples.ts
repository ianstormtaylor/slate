export const EXAMPLE_NAMES_AND_PATHS = [
  ['Android Tests', 'android-tests'],
  ['Checklists', 'check-lists'],
  ['Code Highlighting', 'code-highlighting'],
  ['Collaboration', 'collaboration'],
  ['Controlled value', 'controlled-value'],
  ['Custom Placeholder', 'custom-placeholder'],
  ['Decorations Async', 'decorations-async'],
  ['Editable Voids', 'editable-voids'],
  ['Embeds', 'embeds'],
  ['Forced Layout', 'forced-layout'],
  ['Hovering Toolbar', 'hovering-toolbar'],
  ['Huge Document', 'huge-document'],
  ['Images', 'images'],
  ['Inline Void Input', 'inline-void-input'],
  ['Inlines', 'inlines'],
  ['Input Events', 'input-events'],
  ['Insert Text Noop', 'insert-text-noop'],
  ['Markdown Preview', 'markdown-preview'],
  ['Markdown Shortcuts', 'markdown-shortcuts'],
  ['Markdown Sync', 'markdown-sync'],
  ['Mentions', 'mentions'],
  ['Paste HTML', 'paste-html'],
  ['Plain Text', 'plaintext'],
  ['Read-only', 'read-only'],
  ['Rendering in iframes', 'iframe'],
  ['Rich Text', 'richtext'],
  ['Search Highlighting', 'search-highlighting'],
  ['Shadow DOM', 'shadow-dom'],
  ['Styling', 'styling'],
  ['Tables', 'tables'],
] as const

export const HIDDEN_EXAMPLES = [
  'android-tests',
  'inline-void-input',
  'input-events',
  'insert-text-noop',
] as const

export const NON_HIDDEN_EXAMPLES = EXAMPLE_NAMES_AND_PATHS.filter(
  ([, path]) => !HIDDEN_EXAMPLES.includes(path as any)
)
