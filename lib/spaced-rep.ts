// Modified SM-2 spaced repetition algorithm.
// Standard SM-2 + response-time penalty: a correct-but-slow answer signals
// uncertainty and reduces the ease factor instead of rewarding it.

export interface SpacedRepState {
  ease_factor: number
  interval_days: number
  repetitions: number
  next_review_at: Date
}

export interface SpacedRepInput {
  current: SpacedRepState
  was_correct: boolean
  response_time_ms: number
  now?: Date
}

export const EF_MIN = 1.3
export const EF_MAX = 3.0
export const EF_DEFAULT = 2.5
export const SLOW_THRESHOLD_MS = 10_000

export function initialState(now: Date = new Date()): SpacedRepState {
  return {
    ease_factor: EF_DEFAULT,
    interval_days: 0,
    repetitions: 0,
    next_review_at: now,
  }
}

export function updateSpacedRep({
  current,
  was_correct,
  response_time_ms,
  now = new Date(),
}: SpacedRepInput): SpacedRepState {
  let ease_factor = current.ease_factor
  let interval_days: number
  let repetitions: number

  if (!was_correct) {
    repetitions = 0
    interval_days = 1
    ease_factor = clampEF(ease_factor - 0.2)
  } else {
    repetitions = current.repetitions + 1

    if (repetitions === 1) {
      interval_days = 1
    } else if (repetitions === 2) {
      interval_days = 6
    } else {
      interval_days = Math.round(current.interval_days * ease_factor)
    }

    const delta = response_time_ms > SLOW_THRESHOLD_MS ? -0.05 : 0.10
    ease_factor = clampEF(ease_factor + delta)
  }

  const next_review_at = new Date(now.getTime() + interval_days * 24 * 60 * 60 * 1000)

  return { ease_factor, interval_days, repetitions, next_review_at }
}

function clampEF(ef: number): number {
  return Math.max(EF_MIN, Math.min(EF_MAX, ef))
}
