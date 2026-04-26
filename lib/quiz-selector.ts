// Daily-mission question selection.
// Pure function: takes the agent's question pool, their existing responses,
// and current mastery, and returns the questions to serve in this session.
//
// Selection priority:
//   1. Items due for review (next_review_at <= now), sorted most-overdue-first.
//   2. Backfill with new (never-seen) questions from the agent's weakest topic.
//   3. Once every topic is mastered (band >= 3), interleave across topics
//      instead of clustering.

import type { DomainSlug } from './schemas/domains'

export interface QuestionPoolItem {
  id: string                 // content_id
  topic_slug: DomainSlug
}

export interface ResponseState {
  question_id: string        // content_id
  next_review_at: Date
}

export interface MasteryState {
  topic_slug: DomainSlug
  mastery_band: number       // 0–5
}

export interface SelectQuestionsInput {
  pool: QuestionPoolItem[]
  responses: ResponseState[]
  mastery: MasteryState[]
  session_size: number
  now?: Date
}

const FOUNDATION_BAND = 3

export function selectQuestions({
  pool,
  responses,
  mastery,
  session_size,
  now = new Date(),
}: SelectQuestionsInput): QuestionPoolItem[] {
  const responseByQid = new Map(responses.map((r) => [r.question_id, r]))
  const poolById = new Map(pool.map((q) => [q.id, q]))

  // Step 1 — due for review
  const dueResponses = responses
    .filter((r) => r.next_review_at <= now && poolById.has(r.question_id))
    .sort((a, b) => a.next_review_at.getTime() - b.next_review_at.getTime())
  const due: QuestionPoolItem[] = dueResponses
    .map((r) => poolById.get(r.question_id)!)
    .slice(0, session_size)

  if (due.length >= session_size) return due

  // Step 2 — backfill with new questions, weakest topic first
  const seenIds = new Set([...responseByQid.keys(), ...due.map((q) => q.id)])
  const newQuestions = pool.filter((q) => !seenIds.has(q.id))

  const allMastered = mastery.length > 0 && mastery.every((m) => m.mastery_band >= FOUNDATION_BAND)
  const ordered = allMastered
    ? interleaveByTopic(newQuestions)
    : sortByWeakestTopic(newQuestions, mastery)

  return [...due, ...ordered].slice(0, session_size)
}

function sortByWeakestTopic(
  questions: QuestionPoolItem[],
  mastery: MasteryState[],
): QuestionPoolItem[] {
  const bandByTopic = new Map(mastery.map((m) => [m.topic_slug, m.mastery_band]))
  // Topics not yet seen get band 0 (treat as weakest).
  return [...questions].sort((a, b) => {
    const ba = bandByTopic.get(a.topic_slug) ?? 0
    const bb = bandByTopic.get(b.topic_slug) ?? 0
    return ba - bb
  })
}

function interleaveByTopic(questions: QuestionPoolItem[]): QuestionPoolItem[] {
  const buckets = new Map<DomainSlug, QuestionPoolItem[]>()
  for (const q of questions) {
    const list = buckets.get(q.topic_slug) ?? []
    list.push(q)
    buckets.set(q.topic_slug, list)
  }
  const order = [...buckets.keys()]
  const result: QuestionPoolItem[] = []
  let added = true
  while (added) {
    added = false
    for (const slug of order) {
      const next = buckets.get(slug)?.shift()
      if (next) {
        result.push(next)
        added = true
      }
    }
  }
  return result
}
