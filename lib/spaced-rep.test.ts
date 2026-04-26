import { describe, expect, it } from 'vitest'
import {
  EF_DEFAULT,
  EF_MAX,
  EF_MIN,
  SLOW_THRESHOLD_MS,
  initialState,
  updateSpacedRep,
} from './spaced-rep'

const NOW = new Date('2026-04-25T12:00:00Z')
const fastMs = 3_000
const slowMs = SLOW_THRESHOLD_MS + 1

describe('updateSpacedRep', () => {
  it('schedules brand-new correct answers at 1 day, then 6, then EF-multiplied', () => {
    let state = initialState(NOW)

    state = updateSpacedRep({ current: state, was_correct: true, response_time_ms: fastMs, now: NOW })
    expect(state.repetitions).toBe(1)
    expect(state.interval_days).toBe(1)

    state = updateSpacedRep({ current: state, was_correct: true, response_time_ms: fastMs, now: NOW })
    expect(state.repetitions).toBe(2)
    expect(state.interval_days).toBe(6)

    const efBefore = state.ease_factor
    state = updateSpacedRep({ current: state, was_correct: true, response_time_ms: fastMs, now: NOW })
    expect(state.repetitions).toBe(3)
    expect(state.interval_days).toBe(Math.round(6 * efBefore))
  })

  it('resets repetitions and interval to 1 day on incorrect answer', () => {
    let state = initialState(NOW)
    for (let i = 0; i < 5; i++) {
      state = updateSpacedRep({ current: state, was_correct: true, response_time_ms: fastMs, now: NOW })
    }
    expect(state.repetitions).toBeGreaterThan(0)

    const after = updateSpacedRep({ current: state, was_correct: false, response_time_ms: fastMs, now: NOW })
    expect(after.repetitions).toBe(0)
    expect(after.interval_days).toBe(1)
  })

  it('penalizes ease factor on incorrect answer', () => {
    const state = initialState(NOW)
    const after = updateSpacedRep({ current: state, was_correct: false, response_time_ms: fastMs, now: NOW })
    expect(after.ease_factor).toBeLessThan(EF_DEFAULT)
    expect(after.ease_factor).toBeCloseTo(EF_DEFAULT - 0.2, 5)
  })

  it('rewards ease factor on a confident correct answer', () => {
    const state = initialState(NOW)
    const after = updateSpacedRep({ current: state, was_correct: true, response_time_ms: fastMs, now: NOW })
    expect(after.ease_factor).toBeGreaterThan(EF_DEFAULT)
  })

  it('penalizes ease factor on a slow correct answer', () => {
    const state = initialState(NOW)
    const after = updateSpacedRep({ current: state, was_correct: true, response_time_ms: slowMs, now: NOW })
    expect(after.ease_factor).toBeLessThan(EF_DEFAULT)
  })

  it('clamps ease factor at the minimum after many wrong answers', () => {
    let state = initialState(NOW)
    for (let i = 0; i < 50; i++) {
      state = updateSpacedRep({ current: state, was_correct: false, response_time_ms: fastMs, now: NOW })
    }
    expect(state.ease_factor).toBe(EF_MIN)
  })

  it('clamps ease factor at the maximum after many fast correct answers', () => {
    let state = initialState(NOW)
    for (let i = 0; i < 50; i++) {
      state = updateSpacedRep({ current: state, was_correct: true, response_time_ms: fastMs, now: NOW })
    }
    expect(state.ease_factor).toBe(EF_MAX)
  })

  it('schedules the next review by interval_days from now', () => {
    const state = initialState(NOW)
    const after = updateSpacedRep({ current: state, was_correct: true, response_time_ms: fastMs, now: NOW })
    const expected = new Date(NOW.getTime() + after.interval_days * 24 * 60 * 60 * 1000)
    expect(after.next_review_at.toISOString()).toBe(expected.toISOString())
  })
})
