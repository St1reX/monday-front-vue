import { z } from 'zod'

export const scheduleDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Podaj datę.')

export const scheduleTimeSchema = z
  .string()
  .trim()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Podaj godzinę w formacie HH:mm.')

export const scheduleEntryFormSchema = z.object({
  id: z.number().int().positive().optional(),
  departmentSlug: z.string().trim().min(1, 'Wybierz dział.'),
  workDate: scheduleDateSchema,
  machineName: z.string().trim().min(1, 'Podaj maszynę.'),
  personName: z.string().trim().min(1, 'Podaj osobę lub skład.'),
  time: scheduleTimeSchema,
})

export const scheduleEntriesQuerySchema = z.object({
  departmentSlug: z.string().trim().optional(),
  from: scheduleDateSchema.optional(),
  to: scheduleDateSchema.optional(),
})

export const scheduleEntryInputSchema = z.object({
  departmentSlug: z.string().trim().min(1, 'Wybierz dział.'),
  workDate: scheduleDateSchema,
  machineName: z.string().trim().min(1, 'Podaj maszynę.'),
  personName: z.string().trim().min(1, 'Podaj osobę lub skład.'),
  timeMinutes: z.number().int().min(0).max(1439),
})

export const scheduleEntryPatchInputSchema = scheduleEntryInputSchema.partial()
