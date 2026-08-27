import type { z } from 'zod'

import type {
  announcementCommentSchema,
  announcementInputSchema,
  announcementReactionSchema,
} from '@/types/announcements/schemas/announcements.schema'

export type AnnouncementInput = z.infer<typeof announcementInputSchema>

export type AnnouncementCommentInput = z.infer<typeof announcementCommentSchema>

export type AnnouncementReactionInput = z.infer<typeof announcementReactionSchema>
