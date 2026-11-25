import { z } from 'zod'

export const todoTaskInputSchema = z.object({
  text: z.string().trim().min(1, 'Wpisz treść zadania.'),
  assignees: z
    .array(z.number().int().positive())
    .min(1, 'Przypisz zadanie przynajmniej jednej osobie.')
    .transform((userIds) => [...new Set(userIds)]),
})

export const todoTaskPatchSchema = todoTaskInputSchema
  .extend({
    isDone: z.boolean(),
    isArchived: z.boolean(),
  })
  .partial()

export const getTodoTasksQuerySchema = z.object({ isArchived: z.boolean().optional() })
