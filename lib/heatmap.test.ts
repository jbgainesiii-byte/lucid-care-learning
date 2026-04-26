import { describe, expect, it } from 'vitest'
import { heatCellFor, teamBandAverage } from './heatmap'

describe('heatCellFor', () => {
  it('returns the no-data cell for band 0', () => {
    const cell = heatCellFor(0)
    expect(cell.label).toBe('—')
  })

  it('returns distinct cells for each band 1–5', () => {
    const labels = [1, 2, 3, 4, 5].map((b) => heatCellFor(b).label)
    expect(new Set(labels).size).toBe(5)
  })

  it('clamps out-of-range bands', () => {
    expect(heatCellFor(-3).label).toBe('—')
    expect(heatCellFor(99).label).toBe('5')
  })

  it('rounds fractional bands', () => {
    expect(heatCellFor(3.4).label).toBe('3')
    expect(heatCellFor(3.6).label).toBe('4')
  })
})

describe('teamBandAverage', () => {
  it('returns null when nobody has any data', () => {
    expect(teamBandAverage([0, 0, 0])).toBeNull()
    expect(teamBandAverage([])).toBeNull()
  })

  it('ignores band-0 (no-data) agents in the rollup', () => {
    expect(teamBandAverage([0, 4, 4])).toBe(4)
  })

  it('averages meaningful bands', () => {
    expect(teamBandAverage([2, 4])).toBe(3)
  })
})
