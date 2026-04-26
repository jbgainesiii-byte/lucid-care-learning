import { describe, expect, it } from 'vitest'
import { selectQuestions, type QuestionPoolItem, type ResponseState, type MasteryState } from './quiz-selector'

const NOW = new Date('2026-04-25T12:00:00Z')
const HOUR = 60 * 60 * 1000

const Q = (id: string, topic: QuestionPoolItem['topic_slug']): QuestionPoolItem => ({ id, topic_slug: topic })

describe('selectQuestions', () => {
  it('returns up to session_size due questions, most-overdue first', () => {
    const pool = [Q('q1', 'charging'), Q('q2', 'models'), Q('q3', 'service')]
    const responses: ResponseState[] = [
      { question_id: 'q1', next_review_at: new Date(NOW.getTime() - HOUR) },     // 1h overdue
      { question_id: 'q2', next_review_at: new Date(NOW.getTime() - 5 * HOUR) }, // 5h overdue
      { question_id: 'q3', next_review_at: new Date(NOW.getTime() + HOUR) },     // not due yet
    ]
    const result = selectQuestions({ pool, responses, mastery: [], session_size: 5, now: NOW })
    expect(result.map((q) => q.id)).toEqual(['q2', 'q1'])
  })

  it('backfills with new questions when fewer due than session_size', () => {
    const pool = [Q('q1', 'charging'), Q('q2', 'models'), Q('q3', 'service')]
    const responses: ResponseState[] = [
      { question_id: 'q1', next_review_at: new Date(NOW.getTime() - HOUR) },
    ]
    const result = selectQuestions({ pool, responses, mastery: [], session_size: 3, now: NOW })
    expect(result).toHaveLength(3)
    expect(result[0].id).toBe('q1') // due first
    expect(result.map((q) => q.id).sort()).toEqual(['q1', 'q2', 'q3'])
  })

  it('prioritizes weakest-topic backfill questions before stronger-topic ones', () => {
    const pool = [Q('q-charge', 'charging'), Q('q-models', 'models'), Q('q-soft', 'soft-skills')]
    const mastery: MasteryState[] = [
      { topic_slug: 'charging', mastery_band: 4 },
      { topic_slug: 'models', mastery_band: 1 },          // weakest
      { topic_slug: 'soft-skills', mastery_band: 3 },
    ]
    const result = selectQuestions({ pool, responses: [], mastery, session_size: 3, now: NOW })
    expect(result[0].id).toBe('q-models') // weakest topic first
  })

  it('interleaves across topics once everything is at foundation band (>=3)', () => {
    const pool = [
      Q('a1', 'charging'), Q('a2', 'charging'),
      Q('b1', 'models'), Q('b2', 'models'),
    ]
    const mastery: MasteryState[] = [
      { topic_slug: 'charging', mastery_band: 4 },
      { topic_slug: 'models', mastery_band: 4 },
    ]
    const result = selectQuestions({ pool, responses: [], mastery, session_size: 4, now: NOW })
    // Expect alternation, not clumping
    expect(result[0].topic_slug).not.toBe(result[1].topic_slug)
    expect(result[2].topic_slug).not.toBe(result[3].topic_slug)
  })

  it('never returns more than session_size questions', () => {
    const pool = Array.from({ length: 20 }, (_, i) => Q(`q${i}`, 'charging'))
    const result = selectQuestions({ pool, responses: [], mastery: [], session_size: 5, now: NOW })
    expect(result).toHaveLength(5)
  })

  it('skips responses whose question is no longer in the pool', () => {
    const pool = [Q('q1', 'charging')]
    const responses: ResponseState[] = [
      { question_id: 'q-deleted', next_review_at: new Date(NOW.getTime() - HOUR) },
      { question_id: 'q1', next_review_at: new Date(NOW.getTime() - HOUR) },
    ]
    const result = selectQuestions({ pool, responses, mastery: [], session_size: 5, now: NOW })
    expect(result.map((q) => q.id)).toEqual(['q1'])
  })
})
