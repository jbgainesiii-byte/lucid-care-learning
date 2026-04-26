import { z } from 'zod'
import { DomainSlugSchema } from './domains'

export const LessonFrontmatterSchema = z.object({
  title: z.string().min(1),
  topic_slug: DomainSlugSchema,
  estimated_minutes: z.number().int().positive(),
  prerequisites: z.array(z.string()).default([]),
  last_reviewed: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD'),
})

export type LessonFrontmatter = z.infer<typeof LessonFrontmatterSchema>
