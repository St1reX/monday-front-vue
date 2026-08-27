import { z } from 'zod'

export const getProjectsQuerySchema = z.object({
  status: z.string().trim().optional(),
})

export const projectFormSchema = z.object({
  id: z.string().trim().optional(),
  title: z.string().trim().min(1, 'Podaj tytuł projektu.'),
  description: z.string().trim().optional(),
  status: z.string().trim().nullable().optional(),
  assignees: z.array(z.number().int().positive()).default([]),
})

export const projectInputSchema = z.object({
  title: z.string().trim().min(1, 'Podaj tytuł projektu.'),
  description: z.string().trim().optional(),
  status: z.string().trim().optional(),
  assignees: z.array(z.number().int().positive()).optional(),
})

export const projectPatchInputSchema = projectInputSchema.partial()

export const projectCommentSchema = z.object({
  comment: z.string().trim().min(1, 'Komentarz nie może być pusty.'),
})

export const assignProjectSchema = z.object({
  userId: z.number().int().positive(),
})
