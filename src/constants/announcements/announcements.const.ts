export const announcementReactions = {
  like: 'like',
  heart: 'heart',
  sad: 'sad',
} as const

export const announcementReactionValues = [
  announcementReactions.like,
  announcementReactions.heart,
  announcementReactions.sad,
] as const

export type AnnouncementReaction =
  (typeof announcementReactions)[keyof typeof announcementReactions]

export const defaultAnnouncementReactionCounts = {
  [announcementReactions.like]: 0,
  [announcementReactions.heart]: 0,
  [announcementReactions.sad]: 0,
} satisfies Record<AnnouncementReaction, number>

export const announcementReactionOptions = [
  { key: announcementReactions.like, label: 'Lubię', symbol: '👍' },
  { key: announcementReactions.heart, label: 'Super', symbol: '❤️' },
  { key: announcementReactions.sad, label: 'Smutne', symbol: '😟' },
] as const
