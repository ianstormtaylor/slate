import { Editor, EditorInterface } from '../interfaces/editor'
import { Location } from '../interfaces/location'
import { Point } from '../interfaces/point'

export const isStart: EditorInterface['isStart'] = (editor, point, at) => {
  // PERF: If the offset isn't `0` we know it's not the start of a path.
  if (Location.isPath(at) && point.offset !== 0) {
    return false
  }

  const start = Editor.start(editor, at)
  return Point.equals(point, start)
}
