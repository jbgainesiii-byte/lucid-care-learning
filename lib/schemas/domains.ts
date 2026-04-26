import { z } from 'zod'

export const DOMAIN_SLUGS = [
  'charging',
  'models',
  'dreamdrive',
  'software',
  'service',
  'soft-skills',
] as const

export const DomainSlugSchema = z.enum(DOMAIN_SLUGS)
export type DomainSlug = z.infer<typeof DomainSlugSchema>

export const DifficultySchema = z.enum(['foundation', 'standard', 'advanced'])
export type Difficulty = z.infer<typeof DifficultySchema>
