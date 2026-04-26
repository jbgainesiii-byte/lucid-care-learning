import { describe, expect, it } from 'vitest'
import { DOMAIN_SLUGS, type DomainSlug } from './schemas/domains'
import { computeMastery, MASTERY_WINDOW_DAYS, type ResponseSample } from './mastery'

const NOW = new Date('2026-04-25T12:00:00Z')
const day = (offsetDays: number) => new Date(NOW.getTime() - offsetDays * 24 * 60 * 60 * 1000)

const r = (topic: DomainSlug, correct: boolean, daysAgo = 1): ResponseSample => ({
  question_id: `${topic}-${Math.random()}`,
  topic_slug: topic,
  is_correct: correct,
  answered_at: day(daysAgo),
})

describe('computeMastery', () => {
  it('returns band 0 for any topic with no responses', () => {
    const result = computeMastery([], DOMAIN_SLUGS, NOW)
    expect(result).toHaveLength(DOMAIN_SLUGS.length)
    for (const m of result) {
      expect(m.mastery_band).toBe(0)
      expect(m.items_seen).toBe(0)
      expect(m.accuracy_30d).toBe(0)
      expect(m.last_practiced_at).toBeNull()
    }
  })

  it('returns band 1 when fewer than 5 items in the recent window', () => {
    const responses = [r('charging', true), r('charging', true), r('charging', true)]
    const result = computeMastery(responses, ['charging'], NOW)
    expect(result[0].mastery_band).toBe(1)
    expect(result[0].items_seen).toBe(3)
  })

  it('returns band 5 only with 90%+ accuracy and 15+ recent items', () => {
    const responses: ResponseSample[] = []
    for (let i = 0; i < 18; i++) responses.push(r('charging', true))
    const result = computeMastery(responses, ['charging'], NOW)
    expect(result[0].mastery_band).toBe(5)
    expect(result[0].accuracy_30d).toBe(1)
  })

  it('returns band 3 for solid foundation accuracy', () => {
    const responses = [
      ...Array.from({ length: 7 }, () => r('charging', true)),
      ...Array.from({ length: 3 }, () => r('charging', false)),
    ]
    const result = computeMastery(responses, ['charging'], NOW)
    expect(result[0].mastery_band).toBe(3)
    expect(result[0].accuracy_30d).toBeCloseTo(0.7, 5)
  })

  it('excludes responses outside the 30-day window from accuracy', () => {
    const responses = [
      r('charging', false, MASTERY_WINDOW_DAYS + 5), // older — should be ignored for accuracy
      r('charging', true, 1),
      r('charging', true, 2),
      r('charging', true, 3),
      r('charging', true, 4),
      r('charging', true, 5),
    ]
    const result = computeMastery(responses, ['charging'], NOW)
    expect(result[0].items_seen).toBe(6)            // counts ever
    expect(result[0].accuracy_30d).toBe(1)          // only in-window
  })

  it('reports the most recent answered_at as last_practiced_at', () => {
    const responses = [r('charging', true, 7), r('charging', true, 1), r('charging', true, 3)]
    const result = computeMastery(responses, ['charging'], NOW)
    expect(result[0].last_practiced_at).toEqual(day(1))
  })

  it('does not bleed responses across topics', () => {
    const responses = [r('charging', true), r('charging', true), r('charging', true), r('charging', true), r('charging', true)]
    const result = computeMastery(responses, ['charging', 'models'], NOW)
    const charging = result.find((m) => m.topic_slug === 'charging')!
    const models = result.find((m) => m.topic_slug === 'models')!
    expect(charging.items_seen).toBe(5)
    expect(models.items_seen).toBe(0)
    expect(models.mastery_band).toBe(0)
  })
})
