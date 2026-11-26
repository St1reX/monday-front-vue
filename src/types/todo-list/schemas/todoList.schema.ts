import { z } from 'zod'

const assignmentIdsSchema = z
  .array(z.number().int().positive())
  .transform((ids) => [...new Set(ids)])

const todoTaskFieldsSchema = z.object({
  text: z.string().trim().min(1, 'Wpisz treść zadania.'),
  priority: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
  assignees: assignmentIdsSchema,
  departmentIds: assignmentIdsSchema,
})

export const todoTaskInputSchema = todoTaskFieldsSchema.refine(
  (input) => Boolean(input.assignees.length) !== Boolean(input.departmentIds.length),
  { message: 'Wybierz przynajmniej jedną osobę albo dział. Nie można łączyć obu przypisań.' },
)

export const todoTaskPatchSchema = todoTaskFieldsSchema
  .extend({
    isDone: z.boolean(),
    isArchived: z.boolean(),
  })
  .partial()
  .refine(
    (input) => {
      if (input.assignees === undefined && input.departmentIds === undefined) return true
      if (input.assignees === undefined || input.departmentIds === undefined) return false
      return Boolean(input.assignees.length) !== Boolean(input.departmentIds.length)
    },
    { message: 'Przy zmianie przypisania podaj osoby i działy, wypełniając tylko jedną z list.' },
  )

export const getTodoTasksQuerySchema = z.object({
  isArchived: z.boolean().optional(),
  source: z.enum(['users', 'departments']).optional(),
})
