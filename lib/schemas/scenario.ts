import { z } from 'zod'
import { DifficultySchema, DomainSlugSchema } from './domains'

export const ResponseQualitySchema = z.enum(['poor', 'acceptable', 'strong'])
export type ResponseQuality = z.infer<typeof ResponseQualitySchema>

export const ScenarioOutcomeSchema = z.enum(['resolution', 'escalation', 'churn'])
export type ScenarioOutcome = z.infer<typeof ScenarioOutcomeSchema>

const AgentResponseSchema = z.object({
  response_text: z.string().min(1),
  quality: ResponseQualitySchema,
  leads_to_node: z.string().optional(),
  leads_to_outcome: ScenarioOutcomeSchema.optional(),
  feedback: z.string().min(1),
}).refine(
  (r) => Boolean(r.leads_to_node) !== Boolean(r.leads_to_outcome),
  { message: 'Each response must lead to exactly one of leads_to_node or leads_to_outcome' },
)

export const ScenarioNodeSchema = z.object({
  id: z.string().min(1),
  customer_message: z.string().min(1),
  agent_responses: z.array(AgentResponseSchema).min(2).max(4),
})

export const ScenarioSchema = z.object({
  id: z.string().min(1),
  topic_slug: DomainSlugSchema,
  title: z.string().min(1),
  difficulty: DifficultySchema,
  opening_setup: z.string().min(1),
  starting_node_id: z.string().min(1),
  nodes: z.array(ScenarioNodeSchema).min(1),
  outcomes: z.object({
    resolution: z.string().min(1),
    escalation: z.string().min(1),
    churn: z.string().min(1),
  }),
}).superRefine((scenario, ctx) => {
  const nodeIds = new Set(scenario.nodes.map((n) => n.id))
  if (!nodeIds.has(scenario.starting_node_id)) {
    ctx.addIssue({
      code: 'custom',
      message: `starting_node_id "${scenario.starting_node_id}" does not match any node`,
      path: ['starting_node_id'],
    })
  }
  scenario.nodes.forEach((node, nIdx) => {
    node.agent_responses.forEach((res, rIdx) => {
      if (res.leads_to_node && !nodeIds.has(res.leads_to_node)) {
        ctx.addIssue({
          code: 'custom',
          message: `leads_to_node "${res.leads_to_node}" does not match any node`,
          path: ['nodes', nIdx, 'agent_responses', rIdx, 'leads_to_node'],
        })
      }
    })
  })
})

export type Scenario = z.infer<typeof ScenarioSchema>
