import type { LucideIcon } from '@lucide/vue'

import type { AnnouncementReaction } from './announcements.response.types'

export type AnnouncementFormValues = {
  id?: number
  title: string
  content: string
  targetUserIds: number[]
}

export type AnnouncementReactionOption = {
  key: AnnouncementReaction
  label: string
  icon: LucideIcon
}
