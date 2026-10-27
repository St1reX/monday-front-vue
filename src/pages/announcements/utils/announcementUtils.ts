import DOMPurify from 'dompurify'

import { defaultAnnouncementReactionCounts } from '@/constants/announcements/announcements.const'
import type { Announcement } from '@/types/announcements/responses/announcements.response.types'

const allowedTags = ['a', 'b', 'br', 'em', 'i', 'li', 'ol', 'p', 's', 'strong', 'u', 'ul']
const allowedHrefPattern = /^(?:https?:\/\/|\/)/i

export function sanitizeAnnouncementContent(content: string): string {
  const sanitizedContent = DOMPurify.sanitize(content, {
    ALLOWED_TAGS: allowedTags,
    ALLOWED_ATTR: ['href'],
    ALLOWED_URI_REGEXP: allowedHrefPattern,
    ALLOW_ARIA_ATTR: false,
    ALLOW_DATA_ATTR: false,
  })

  const template = document.createElement('template')
  template.innerHTML = sanitizedContent

  template.content.querySelectorAll('a').forEach((link) => {
    link.setAttribute('target', '_blank')
    link.setAttribute('rel', 'noopener noreferrer')
  })

  return template.innerHTML
}

export function getPlainTextFromHtml(content: string): string {
  const template = document.createElement('template')
  template.innerHTML = content

  return (template.content.textContent ?? '').trim()
}

export function normalizeAnnouncement(announcement: Announcement): Announcement {
  return {
    ...announcement,
    content: sanitizeAnnouncementContent(announcement.content),
    comments: announcement.comments ?? [],
    commentsCount: announcement.commentsCount ?? announcement.comments?.length ?? 0,
    reactions: announcement.reactions ?? { ...defaultAnnouncementReactionCounts },
    userReaction: announcement.userReaction ?? null,
  }
}
