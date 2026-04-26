// Heat-map cell colors keyed to mastery bands.
// Color tokens come from the v2 prototype palette in /prototypes/lucid-care-platform.html.

export interface HeatCell {
  bg: string                  // CSS hex for the cell background
  fg: string                  // CSS hex for the label text
  label: string               // single-character label for accessibility/scannability
}

const HEAT: Record<number, HeatCell> = {
  0: { bg: '#f0f0f0', fg: '#8a8a8a', label: '—' },   // no data
  1: { bg: '#f5d5d5', fg: '#5a2424', label: '1' },   // weak
  2: { bg: '#ecbdbd', fg: '#5a2424', label: '2' },
  3: { bg: '#e8d4a8', fg: '#5a4524', label: '3' },   // foundation
  4: { bg: '#d4e0c5', fg: '#244524', label: '4' },
  5: { bg: '#8fb890', fg: '#0f2410', label: '5' },   // mastered
}

export function heatCellFor(mastery_band: number): HeatCell {
  const clamped = Math.max(0, Math.min(5, Math.round(mastery_band)))
  return HEAT[clamped]
}

// Team rollup: average band across an array of agents' bands for the same topic.
// Returns null when no agent has any data for that topic.
export function teamBandAverage(bands: number[]): number | null {
  const meaningful = bands.filter((b) => b > 0)
  if (meaningful.length === 0) return null
  const sum = meaningful.reduce((a, b) => a + b, 0)
  return sum / meaningful.length
}
