export const announcementReactions = {
  like: 'like',
  heart: 'heart',
  sad: 'sad',
} as const

export type AnnouncementReaction =
  (typeof announcementReactions)[keyof typeof announcementReactions]

export type AnnouncementReactionCounts = Record<AnnouncementReaction, number>

export type AnnouncementTarget = {
  id: number
  username: string
  avatar: string | null
}

export type AnnouncementTargetUser = {
  id: number
  username: string
  avatar: string | null
}

export type AnnouncementComment = {
  id: number
  announcementId: number
  userId: number
  parentCommentId: number | null
  comment: string
  username: string | null
  createdAt: string
}

export type Announcement = {
  id: number
  title: string
  content: string
  createdBy: number | null
  creatorName: string | null
  isForAll: boolean
  targetUsers: AnnouncementTargetUser[]
  isRead?: boolean
  reactions?: AnnouncementReactionCounts
  userReaction?: AnnouncementReaction | null
  comments?: AnnouncementComment[]
  commentsCount?: number
  createdAt: string
}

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

export type AnnouncementUnreadCount = {
  count: number
}

export type AnnouncementReactionResult = {
  reactions: AnnouncementReactionCounts
  userReaction: AnnouncementReaction | null
}

export type AnnouncementMarkAllReadResult = {
  marked: number
}

export type AnnouncementStats = {
  username: string
  department: string | null
  isRead: boolean
  readAt: string | null
}

export type AnnouncementActionResult = {
  message: string
}

export type AnnouncementFormValues = {
  id?: number
  title: string
  content: string
  targetUserIds: number[]
}
