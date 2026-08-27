import type { z } from 'zod'

import type { announcementFormSchema } from '@/types/announcements/schemas/announcements.schema'

export type AnnouncementFormValues = z.infer<typeof announcementFormSchema>
