import type { AnnouncementReaction } from './announcements.response.types'

export type AnnouncementInput = {
  title: string
  content: string
  targetUserIds: number[]
}

export type AnnouncementCommentInput = {
  comment: string
  parentCommentId?: number | null
}

export type AnnouncementReactionInput = {
  reaction: AnnouncementReaction
}
