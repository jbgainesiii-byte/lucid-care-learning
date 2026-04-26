import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { z } from 'zod'
import { QuestionFileSchema, type Question } from './schemas/question'
import { ScenarioSchema, type Scenario } from './schemas/scenario'

const CONTENT_ROOT = join(process.cwd(), 'content')

const DomainsFileSchema = z.object({
  domains: z.array(z.object({
    slug: z.string(),
    name: z.string(),
    description: z.string(),
    sort_order: z.number().int(),
  })),
})

export function loadDomains() {
  const path = join(CONTENT_ROOT, 'config', 'domains.json')
  const raw = JSON.parse(readFileSync(path, 'utf-8'))
  return DomainsFileSchema.parse(raw).domains
}

export function loadAllQuestions(): Question[] {
  const dir = join(CONTENT_ROOT, 'questions')
  const files = readdirSync(dir).filter((f) => f.endsWith('.json'))
  const questions: Question[] = []
  for (const file of files) {
    const raw = JSON.parse(readFileSync(join(dir, file), 'utf-8'))
    const parsed = QuestionFileSchema.parse(raw)
    questions.push(...parsed.questions)
  }
  return questions
}

export function loadAllScenarios(): Scenario[] {
  const dir = join(CONTENT_ROOT, 'scenarios')
  const files = readdirSync(dir).filter((f) => f.endsWith('.json'))
  return files.map((file) => {
    const raw = JSON.parse(readFileSync(join(dir, file), 'utf-8'))
    return ScenarioSchema.parse(raw)
  })
}
