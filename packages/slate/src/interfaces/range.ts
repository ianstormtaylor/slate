import {
  ExtendedType,
  Location,
  Operation,
  Path,
  Point,
  PointEntry,
  isObject,
} from '..'
import { RangeDirection } from '../types/types'

/**
 * `Range` objects are a set of points that refer to a specific span of a Slate
 * document. They can define a span inside a single node or a can span across
 * multiple nodes.
 */
export interface BaseRange {
  anchor: Point
  focus: Point
}

export type Range = ExtendedType<'Range', BaseRange>

/** @hidden @inline */
export interface RangeEdgesOptions {
  reverse?: boolean
}

/** @hidden @inline */
export interface RangeTransformOptions {
  affinity?: RangeDirection | null
}

export interface RangeInterface {
  /**
   * Get the direction of a `range`: `'forward'` when the focus point comes after the anchor point, `'backward'` when it comes before, and `'collapsed'` when they're at the same position.
   */
  direction(range: Range): 'forward' | 'backward' | 'collapsed'

  /**
   * Get the start and end points of a range, in the order in which they appear
   * in the document.
   * @param options Type also exported as `RangeEdgesOptions`
   * @category Queries
   */
  edges(range: Range, options?: RangeEdgesOptions): [Point, Point]

  /**
   * Get the end point of a range according to the order in which it appears in
   * the document.
   * @category Queries
   */
  end(range: Range): Point

  /**
   * Check if a range is exactly equal to another.
   * @category Comparison
   */
  equals(range: Range, another: Range): boolean

  /**
   * Check if a `range` includes a path, a point, or part of another range.
   *
   * For clarity the definition of `includes` can mean partially includes.
   * Another way to describe this is if one Range intersects the other Range.
   * @category Comparison
   */
  includes(range: Range, target: Location): boolean

  /**
   * Check if a range includes another range.
   * @category Comparison
   */
  surrounds(range: Range, target: Range): boolean

  /**
   * Get the intersection of one `range` with `another`. If the two ranges do
   * not overlap, return `null`.
   * @category Relational
   */
  intersection(range: Range, another: Range): Range | null

  /**
   * Check if a range is backward, meaning that its anchor point appears in the
   * document _after_ its focus point. A collapsed range is not backward.
   * @category Queries
   */
  isBackward(range: Range): boolean

  /**
   * Check if a range is collapsed, meaning that both its anchor and focus
   * points refer to the exact same position in the document.
   * @category Queries
   */
  isCollapsed(range: Range): boolean

  /**
   * Check if a range is expanded.
   *
   * This is the opposite of {@link isCollapsed} and is provided for
   * legibility.
   * @category Queries
   */
  isExpanded(range: Range): boolean

  /**
   * Check if a range is forward, meaning that its anchor point appears in the
   * document _before_ its focus point, so a collapsed range counts as forward. Use {@link RangeInterface#direction} to tell collapsed ranges apart.
   * @category Queries
   */
  isForward(range: Range): boolean

  /**
   * Check if a value implements the {@link Range} interface.
   * @category Type Guards
   */
  isRange(value: any): value is Range

  /**
   * Iterate through the two point entries in a `Range`. First it will yield a
   * {@link PointEntry} representing the `anchor`, then the `focus`.
   * @category Queries
   */
  points(range: Range): Generator<PointEntry, void, undefined>

  /**
   * Get the start point of a range according to the order in which it appears
   * in the document.
   * @category Queries
   */
  start(range: Range): Point

  /**
   * Transform a range by an operation.
   * @param options Type also exported as `RangeTransformOptions`
   * @category Relational
   */
  transform(
    range: Range,
    op: Operation,
    options?: RangeTransformOptions
  ): Range | null
}

// eslint-disable-next-line no-redeclare
export const Range: RangeInterface = {
  direction(range: Range): 'forward' | 'backward' | 'collapsed' {
    const order = Point.compare(range.focus, range.anchor)
    return order > 0 ? 'forward' : order < 0 ? 'backward' : 'collapsed'
  },

  edges(range: Range, options: RangeEdgesOptions = {}): [Point, Point] {
    const { reverse = false } = options
    const { anchor, focus } = range
    return Range.isBackward(range) === reverse
      ? [anchor, focus]
      : [focus, anchor]
  },

  end(range: Range): Point {
    const [, end] = Range.edges(range)
    return end
  },

  equals(range: Range, another: Range): boolean {
    return (
      Point.equals(range.anchor, another.anchor) &&
      Point.equals(range.focus, another.focus)
    )
  },

  surrounds(range: Range, target: Range): boolean {
    const intersectionRange = Range.intersection(range, target)
    if (!intersectionRange) {
      return false
    }
    const [start, end] = Range.edges(target)
    return Range.equals(intersectionRange, { anchor: start, focus: end })
  },

  includes(range: Range, target: Location): boolean {
    if (Location.isRange(target)) {
      if (
        Range.includes(range, target.anchor) ||
        Range.includes(range, target.focus)
      ) {
        return true
      }

      const [rs, re] = Range.edges(range)
      const [ts, te] = Range.edges(target)
      return Point.isBefore(ts, rs) && Point.isAfter(te, re)
    }

    const [start, end] = Range.edges(range)
    let isAfterStart = false
    let isBeforeEnd = false

    if (Location.isPoint(target)) {
      isAfterStart = Point.compare(target, start) >= 0
      isBeforeEnd = Point.compare(target, end) <= 0
    } else {
      isAfterStart = Path.compare(target, start.path) >= 0
      isBeforeEnd = Path.compare(target, end.path) <= 0
    }

    return isAfterStart && isBeforeEnd
  },

  intersection(range: Range, another: Range): Range | null {
    const { anchor, focus, ...rest } = range
    const [s1, e1] = Range.edges(range)
    const [s2, e2] = Range.edges(another)
    const start = Point.isBefore(s1, s2) ? s2 : s1
    const end = Point.isBefore(e1, e2) ? e1 : e2

    if (Point.isBefore(end, start)) {
      return null
    } else {
      return { anchor: start, focus: end, ...rest }
    }
  },

  isBackward(range: Range): boolean {
    const { anchor, focus } = range
    return Point.isAfter(anchor, focus)
  },

  isCollapsed(range: Range): boolean {
    const { anchor, focus } = range
    return Point.equals(anchor, focus)
  },

  isExpanded(range: Range): boolean {
    return !Range.isCollapsed(range)
  },

  isForward(range: Range): boolean {
    return !Range.isBackward(range)
  },

  isRange(value: any): value is Range {
    return (
      isObject(value) &&
      Point.isPoint(value.anchor) &&
      Point.isPoint(value.focus)
    )
  },

  *points(range: Range): Generator<PointEntry, void, undefined> {
    yield [range.anchor, 'anchor']
    yield [range.focus, 'focus']
  },

  start(range: Range): Point {
    const [start] = Range.edges(range)
    return start
  },

  transform(
    range: Range | null,
    op: Operation,
    options: RangeTransformOptions = {}
  ): Range | null {
    if (range === null) {
      return null
    }

    const { affinity = 'inward' } = options
    let affinityAnchor: 'forward' | 'backward' | null
    let affinityFocus: 'forward' | 'backward' | null

    if (affinity === 'inward') {
      // If the range is collapsed, make sure to use the same affinity to
      // avoid the two points passing each other and expanding in the opposite
      // direction
      const isCollapsed = Range.isCollapsed(range)
      if (Range.isForward(range)) {
        affinityAnchor = 'forward'
        affinityFocus = isCollapsed ? affinityAnchor : 'backward'
      } else {
        affinityAnchor = 'backward'
        affinityFocus = isCollapsed ? affinityAnchor : 'forward'
      }
    } else if (affinity === 'outward') {
      if (Range.isForward(range)) {
        affinityAnchor = 'backward'
        affinityFocus = 'forward'
      } else {
        affinityAnchor = 'forward'
        affinityFocus = 'backward'
      }
    } else {
      affinityAnchor = affinity
      affinityFocus = affinity
    }
    const anchor = Point.transform(range.anchor, op, {
      affinity: affinityAnchor,
    })
    const focus = Point.transform(range.focus, op, { affinity: affinityFocus })

    if (!anchor || !focus) {
      return null
    }

    return { ...range, anchor, focus }
  },
}
