import type { z } from 'zod'

import type { scheduleEntryFormSchema } from '@/types/schedule/schemas/schedule.schema'

export type ScheduleEntryFormValues = z.infer<typeof scheduleEntryFormSchema>
