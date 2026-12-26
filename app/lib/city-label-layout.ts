// Greedy placement of city labels around their dots, mirroring the geometry of .city-marker and
// .city-marker-label in app/assets/css/main.css (all offsets are px from the dot centre).
export type LabelPosition = 'right' | 'left' | 'top' | 'bottom' | 'top-right' | 'bottom-right' | 'top-left' | 'bottom-left'
export type LabelPlacement = LabelPosition | 'hidden'

export interface LabelCandidate {
  id: string
  /** Dot centre in screen px. */
  x: number
  y: number
  /** Rendered label width in px. */
  width: number
}

interface ScreenBox { left: number; right: number; top: number; bottom: number }

const SIDE_OFFSET_PX = 11
const HALF_HEIGHT_PX = 7
const STACK_OFFSET_PX = 7
const DIAGONAL_INSET_PX = 4
const LABEL_GAP_PX = 3
const DOT_HALF_SIZE_PX = 6

export const LABEL_POSITIONS: readonly LabelPosition[] = ['right', 'left', 'top', 'bottom', 'top-right', 'bottom-right', 'top-left', 'bottom-left']

export function labelBox({ x, y, width }: LabelCandidate, position: LabelPosition): ScreenBox {
  const height = HALF_HEIGHT_PX * 2
  const vertical = position.startsWith('top')
    ? { top: y - STACK_OFFSET_PX - height, bottom: y - STACK_OFFSET_PX }
    : position.startsWith('bottom')
      ? { top: y + STACK_OFFSET_PX, bottom: y + STACK_OFFSET_PX + height }
      : { top: y - HALF_HEIGHT_PX, bottom: y + HALF_HEIGHT_PX }
  const left = position === 'right' ? x + SIDE_OFFSET_PX
    : position === 'left' ? x - SIDE_OFFSET_PX - width
      : position === 'top' || position === 'bottom' ? x - width / 2
        : position.endsWith('-right') ? x + DIAGONAL_INSET_PX
          : x - DIAGONAL_INSET_PX - width
  return { left, right: left + width, ...vertical }
}

const dotBox = ({ x, y }: LabelCandidate): ScreenBox =>
  ({ left: x - DOT_HALF_SIZE_PX, right: x + DOT_HALF_SIZE_PX, top: y - DOT_HALF_SIZE_PX, bottom: y + DOT_HALF_SIZE_PX })

const overlaps = (a: ScreenBox, b: ScreenBox) =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom

/**
 * Places labels in priority order (most important first). A label may never overlap a placed label or a
 * more important city's dot; among the positions that remain it takes the one covering the fewest lesser
 * dots (ties go to LABEL_POSITIONS order), else it is hidden. A city whose dot already sits under a
 * placed label is hidden too. `forcedId` always gets a label on the right.
 */
export function placeCityLabels(candidates: readonly LabelCandidate[], forcedId?: string): Map<string, LabelPlacement> {
  const dots = candidates.map(dotBox)
  const placed: ScreenBox[] = []
  const result = new Map<string, LabelPlacement>()

  candidates.forEach((candidate, rank) => {
    const forced = candidate.id === forcedId
    if (!forced && placed.some((box) => overlaps(box, dots[rank]!))) {
      result.set(candidate.id, 'hidden')
      return
    }

    const clearOfLabels = (box: ScreenBox) =>
      !placed.some((other) => overlaps(other, { ...box, left: box.left - LABEL_GAP_PX, right: box.right + LABEL_GAP_PX }))
    const clearOfMoreImportantDots = (box: ScreenBox) =>
      !dots.some((dot, index) => index < rank && overlaps(dot, box))
    const lesserDotsCovered = (box: ScreenBox) =>
      dots.filter((dot, index) => index > rank && overlaps(dot, box)).length

    const best = forced
      ? { position: 'right' as const, box: labelBox(candidate, 'right') }
      : LABEL_POSITIONS
        .map((position) => ({ position, box: labelBox(candidate, position) }))
        .filter(({ box }) => clearOfLabels(box) && clearOfMoreImportantDots(box))
        .map((option) => ({ ...option, cost: lesserDotsCovered(option.box) }))
        .sort((a, b) => a.cost - b.cost)[0]

    result.set(candidate.id, best?.position ?? 'hidden')
    if (best) placed.push(best.box)
  })
  return result
}
