import { describe, expect, test } from 'bun:test'
import { labelBox, placeCityLabels, type LabelCandidate, type LabelPosition } from './city-label-layout'

const overlaps = (a: ReturnType<typeof labelBox>, b: ReturnType<typeof labelBox>) =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom

const shownBoxes = (candidates: LabelCandidate[], placements: Map<string, string>) =>
  candidates.flatMap((c) => {
    const p = placements.get(c.id)
    return p && p !== 'hidden' ? [labelBox(c, p as LabelPosition)] : []
  })

describe('placeCityLabels', () => {
  test('puts a lone label to the right of its dot', () => {
    expect(placeCityLabels([{ id: 'lima', x: 100, y: 100, width: 30 }]).get('lima')).toBe('right')
  })

  test('moves a less important label instead of overlapping a more important one', () => {
    const candidates = [
      { id: 'big', x: 100, y: 100, width: 60 },
      { id: 'small', x: 100, y: 112, width: 60 }
    ]
    const placements = placeCityLabels(candidates)
    expect(placements.get('big')).toBe('right')
    expect(placements.get('small')).not.toBe('hidden')
    const [big, small] = shownBoxes(candidates, placements)
    expect(overlaps(big!, small!)).toBe(false)
  })

  test('labels a major city boxed in by lesser dots and hides the labels of dots it covers', () => {
    const ring = [[-20, 0], [20, 0], [0, -20], [0, 20], [-18, -18], [18, -18], [-18, 18], [18, 18]]
    const candidates = [
      { id: 'capital', x: 200, y: 200, width: 50 },
      ...ring.map(([dx, dy], i) => ({ id: `town-${i}`, x: 200 + dx!, y: 200 + dy!, width: 30 }))
    ]
    const placements = placeCityLabels(candidates)
    expect(placements.get('capital')).toBe('right')
    expect(placements.get('town-1')).toBe('hidden')
  })

  test('prefers the position that covers the fewest lesser dots', () => {
    const lesser = [[20, 0], [40, 0], [-20, 0], [0, -20], [0, 20], [-18, -18], [18, -18], [-18, 18], [18, 18]]
    const candidates = [
      { id: 'capital', x: 200, y: 200, width: 50 },
      ...lesser.map(([dx, dy], i) => ({ id: `town-${i}`, x: 200 + dx!, y: 200 + dy!, width: 30 }))
    ]
    expect(placeCityLabels(candidates).get('capital')).toBe('left')
  })

  test('never overlaps shown labels or covers a more important dot in a dense cluster', () => {
    let seed = 7
    const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    const candidates = Array.from({ length: 60 }, (_, i) => ({ id: `c${i}`, x: random() * 300, y: random() * 200, width: 20 + random() * 60 }))
    const placements = placeCityLabels(candidates)
    const boxes = shownBoxes(candidates, placements)
    boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => expect(overlaps(a, b)).toBe(false)))
    candidates.forEach((c, rank) => {
      const p = placements.get(c.id)
      if (!p || p === 'hidden') return
      const box = labelBox(c, p as LabelPosition)
      candidates.slice(0, rank).forEach((more) =>
        expect(overlaps(box, { left: more.x - 6, right: more.x + 6, top: more.y - 6, bottom: more.y + 6 })).toBe(false))
    })
  })

  test('always shows the forced (selected) city on the right', () => {
    const candidates = [
      { id: 'big', x: 100, y: 100, width: 60 },
      { id: 'selected', x: 105, y: 100, width: 40 }
    ]
    expect(placeCityLabels(candidates, 'selected').get('selected')).toBe('right')
  })
})
