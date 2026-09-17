import type { z } from 'zod'

import type {
  assignProjectSchema,
  getProjectsQuerySchema,
  projectCommentSchema,
  projectInputSchema,
  projectPatchInputSchema,
} from '@/types/projects/schemas/projects.schema'

export type GetProjectsQuery = z.infer<typeof getProjectsQuerySchema>

export type ProjectInput = z.infer<typeof projectInputSchema>

export type ProjectPatchInput = z.infer<typeof projectPatchInputSchema>

export type AddProjectCommentInput = z.infer<typeof projectCommentSchema>

export type AssignProjectInput = z.infer<typeof assignProjectSchema>
