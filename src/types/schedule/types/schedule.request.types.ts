import type { z } from 'zod'

import type {
  scheduleEntriesQuerySchema,
  scheduleEntryInputSchema,
  scheduleEntryPatchInputSchema,
} from '@/types/schedule/schemas/schedule.schema'

export type ScheduleEntryInput = z.infer<typeof scheduleEntryInputSchema>

export type ScheduleEntryPatchInput = z.infer<typeof scheduleEntryPatchInputSchema>

export type ScheduleEntriesQuery = z.infer<typeof scheduleEntriesQuerySchema>
