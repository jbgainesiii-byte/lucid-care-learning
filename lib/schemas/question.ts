import { z } from 'zod'
import { DifficultySchema, DomainSlugSchema } from './domains'

export const QuestionSchema = z.object({
  id: z.string().min(1),
  topic_slug: DomainSlugSchema,
  question_text: z.string().min(10),
  options: z.array(z.string().min(1)).min(2).max(4),
  correct_index: z.number().int().min(0).max(3),
  explanation: z.string().min(10),
  difficulty: DifficultySchema.default('standard'),
  scenario_context: z.string().optional(),
  skill_paths: z.array(z.string()).default([]),
}).refine(
  (q) => q.correct_index < q.options.length,
  { message: 'correct_index must point to a valid option', path: ['correct_index'] },
)

export type Question = z.infer<typeof QuestionSchema>

export const QuestionFileSchema = z.object({
  questions: z.array(QuestionSchema).min(1),
})

export type QuestionFile = z.infer<typeof QuestionFileSchema>
