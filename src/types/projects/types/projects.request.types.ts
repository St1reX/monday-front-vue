import type { z } from 'zod'

import type {
  assignProjectTaskSchema,
  getProjectTasksQuerySchema,
  projectCommentSchema,
  projectTaskInputSchema,
  projectTaskPatchInputSchema,
} from '@/types/projects/schemas/projects.schema'

export type GetProjectTasksQuery = z.infer<typeof getProjectTasksQuerySchema>

export type ProjectTaskInput = z.infer<typeof projectTaskInputSchema>

export type ProjectTaskPatchInput = z.infer<typeof projectTaskPatchInputSchema>

export type AddProjectCommentInput = z.infer<typeof projectCommentSchema>

export type AssignProjectTaskInput = z.infer<typeof assignProjectTaskSchema>
