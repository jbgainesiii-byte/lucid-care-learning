// Build-time content sync.
// Reads + validates JSON content from /content. If Supabase env vars are set,
// upserts topics, questions, and scenarios into the database. If not,
// validates only — build still succeeds, but the DB stays untouched.
//
// Validation errors always fail the build.

import { createClient } from '@supabase/supabase-js'
import { loadAllQuestions, loadAllScenarios, loadDomains } from '../lib/content-loader'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY

async function main() {
  console.log('→ Validating content files...')

  const domains = loadDomains()
  const questions = loadAllQuestions()
  const scenarios = loadAllScenarios()

  console.log(`  ✓ ${domains.length} domains`)
  console.log(`  ✓ ${questions.length} questions`)
  console.log(`  ✓ ${scenarios.length} scenarios`)

  const allDomainSlugs = new Set(domains.map((d) => d.slug))
  for (const q of questions) {
    if (!allDomainSlugs.has(q.topic_slug)) {
      throw new Error(`Question ${q.id} references unknown topic "${q.topic_slug}"`)
    }
  }
  for (const s of scenarios) {
    if (!allDomainSlugs.has(s.topic_slug)) {
      throw new Error(`Scenario ${s.id} references unknown topic "${s.topic_slug}"`)
    }
  }

  if (!SUPABASE_URL || !SERVICE_KEY) {
    console.log('→ Skipping DB sync: NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY not set.')
    console.log('  Validation passed.')
    return
  }

  const supabase = createClient(SUPABASE_URL, SERVICE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  console.log('→ Syncing topics...')
  const { error: topicErr } = await supabase
    .from('topics')
    .upsert(
      domains.map((d) => ({
        slug: d.slug,
        name: d.name,
        description: d.description,
        sort_order: d.sort_order,
      })),
      { onConflict: 'slug' },
    )
  if (topicErr) throw topicErr

  const { data: topicRows, error: topicReadErr } = await supabase
    .from('topics')
    .select('id, slug')
  if (topicReadErr) throw topicReadErr
  const topicIdBySlug = new Map((topicRows ?? []).map((t) => [t.slug, t.id]))

  console.log('→ Syncing questions...')
  const { error: qErr } = await supabase
    .from('questions')
    .upsert(
      questions.map((q) => ({
        content_id: q.id,
        topic_id: topicIdBySlug.get(q.topic_slug)!,
        question_text: q.question_text,
        options: q.options,
        correct_index: q.correct_index,
        explanation: q.explanation,
        difficulty: q.difficulty,
        scenario_context: q.scenario_context ?? null,
        skill_paths: q.skill_paths,
      })),
      { onConflict: 'content_id' },
    )
  if (qErr) throw qErr

  console.log('→ Syncing scenarios...')
  const { error: sErr } = await supabase
    .from('scenarios')
    .upsert(
      scenarios.map((s) => ({
        content_id: s.id,
        topic_id: topicIdBySlug.get(s.topic_slug)!,
        title: s.title,
        opening_setup: s.opening_setup,
        difficulty: s.difficulty,
        body: { starting_node_id: s.starting_node_id, nodes: s.nodes, outcomes: s.outcomes },
      })),
      { onConflict: 'content_id' },
    )
  if (sErr) throw sErr

  console.log('✓ Content sync complete.')
}

main().catch((err) => {
  console.error('✗ Content sync failed:')
  console.error(err)
  process.exit(1)
})
