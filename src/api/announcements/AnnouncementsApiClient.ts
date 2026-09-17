import { ApiClient } from '@/api/ApiClient'
import type {
  AnnouncementCommentInput,
  AnnouncementInput,
  AnnouncementReactionInput,
} from '@/types/announcements/requests/announcements.request.types'
import type {
  Announcement,
  AnnouncementActionResult,
  AnnouncementComment,
  AnnouncementMarkAllReadResult,
  AnnouncementReactionResult,
  AnnouncementStats,
  AnnouncementTarget,
  AnnouncementUnreadCount,
} from '@/types/announcements/responses/announcements.response.types'

export class AnnouncementsApiClient extends ApiClient {
  getAnnouncements(): Promise<Announcement[]> {
    return this.get<Announcement[]>('/announcements')
  }

  getTargets(): Promise<AnnouncementTarget[]> {
    return this.get<AnnouncementTarget[]>('/announcements/targets')
  }

  getUnreadCount(): Promise<AnnouncementUnreadCount> {
    return this.get<AnnouncementUnreadCount>('/announcements/unread-count')
  }

  getUnreadAnnouncements(): Promise<Announcement[]> {
    return this.get<Announcement[]>('/announcements/unread')
  }

  createAnnouncement(input: AnnouncementInput): Promise<Announcement> {
    return this.post<Announcement, AnnouncementInput>('/announcements', input)
  }

  updateAnnouncement(id: number, input: AnnouncementInput): Promise<Announcement> {
    return this.put<Announcement, AnnouncementInput>(`/announcements/${id}`, input)
  }

  deleteAnnouncement(id: number): Promise<AnnouncementActionResult> {
    return this.delete<AnnouncementActionResult>(`/announcements/${id}`)
  }

  markAsRead(id: number): Promise<AnnouncementActionResult> {
    return this.post<AnnouncementActionResult>(`/announcements/${id}/read`)
  }

  markAllAsRead(): Promise<AnnouncementMarkAllReadResult> {
    return this.post<AnnouncementMarkAllReadResult>('/announcements/read-all')
  }

  addComment(id: number, input: AnnouncementCommentInput): Promise<AnnouncementComment> {
    return this.post<AnnouncementComment, AnnouncementCommentInput>(
      `/announcements/${id}/comments`,
      input,
    )
  }

  toggleReaction(
    id: number,
    input: AnnouncementReactionInput,
  ): Promise<AnnouncementReactionResult> {
    return this.post<AnnouncementReactionResult, AnnouncementReactionInput>(
      `/announcements/${id}/reactions`,
      input,
    )
  }

  getStats(id: number): Promise<AnnouncementStats[]> {
    return this.get<AnnouncementStats[]>(`/announcements/${id}/stats`)
  }
}

export const announcementsApiClient = new AnnouncementsApiClient()
