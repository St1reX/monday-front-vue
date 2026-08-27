import { z } from 'zod'

export const getProjectTasksQuerySchema = z.object({
  status: z.string().trim().optional(),
})

export const projectTaskFormSchema = z.object({
  id: z.string().trim().optional(),
  title: z.string().trim().min(1, 'Podaj tytuł zadania.'),
  description: z.string().trim().optional(),
  status: z.string().trim().nullable().optional(),
  assignees: z.array(z.number().int().positive()).default([]),
})

export const projectTaskInputSchema = z.object({
  title: z.string().trim().min(1, 'Podaj tytuł zadania.'),
  description: z.string().trim().optional(),
  status: z.string().trim().optional(),
  assignees: z.array(z.number().int().positive()).optional(),
})

export const projectTaskPatchInputSchema = projectTaskInputSchema.partial()

export const projectCommentSchema = z.object({
  comment: z.string().trim().min(1, 'Komentarz nie może być pusty.'),
})

export const assignProjectTaskSchema = z.object({
  userId: z.number().int().positive(),
})
