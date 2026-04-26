// Mastery rollup. Reduces a stream of responses into per-topic mastery state.
//
// Mastery bands (0–5) are derived from rolling-30-day accuracy and items_seen.
// Bands gate higher tiers on item count so a single lucky correct answer
// doesn't push a brand-new topic into "mastered."

import type { DomainSlug } from './schemas/domains'

export interface ResponseSample {
  question_id: string
  topic_slug: DomainSlug
  is_correct: boolean
  answered_at: Date
}

export interface ComputedMastery {
  topic_slug: DomainSlug
  mastery_band: number          // 0–5
  accuracy_30d: number          // 0–1, NaN-free (returns 0 when no items in window)
  items_seen: number            // total ever answered for this topic
  last_practiced_at: Date | null
}

export const MASTERY_WINDOW_DAYS = 30

export function computeMastery(
  responses: ResponseSample[],
  topic_slugs: readonly DomainSlug[],
  now: Date = new Date(),
): ComputedMastery[] {
  const windowStart = new Date(now.getTime() - MASTERY_WINDOW_DAYS * 24 * 60 * 60 * 1000)

  const byTopic = new Map<DomainSlug, ResponseSample[]>()
  for (const slug of topic_slugs) byTopic.set(slug, [])
  for (const r of responses) {
    if (byTopic.has(r.topic_slug)) byTopic.get(r.topic_slug)!.push(r)
  }

  return topic_slugs.map((topic_slug) => {
    const all = byTopic.get(topic_slug)!
    const inWindow = all.filter((r) => r.answered_at >= windowStart)
    const correct = inWindow.filter((r) => r.is_correct).length
    const accuracy_30d = inWindow.length === 0 ? 0 : correct / inWindow.length
    const items_seen = all.length
    const last = all.reduce<Date | null>((acc, r) => {
      if (!acc || r.answered_at > acc) return r.answered_at
      return acc
    }, null)
    return {
      topic_slug,
      mastery_band: computeBand(accuracy_30d, items_seen, inWindow.length),
      accuracy_30d,
      items_seen,
      last_practiced_at: last,
    }
  })
}

// Band mapping. Edit here to change platform-wide behavior.
// Higher bands require both accuracy and a minimum number of in-window items.
function computeBand(accuracy_30d: number, items_seen: number, items_in_window: number): number {
  if (items_seen === 0) return 0
  if (items_in_window < 5) return 1               // not enough recent data → exploratory
  if (accuracy_30d >= 0.90 && items_in_window >= 15) return 5
  if (accuracy_30d >= 0.80 && items_in_window >= 10) return 4
  if (accuracy_30d >= 0.65) return 3              // foundation reached
  if (accuracy_30d >= 0.50) return 2
  return 1
}
