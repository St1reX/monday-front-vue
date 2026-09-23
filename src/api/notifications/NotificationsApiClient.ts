import { ApiClient } from '@/api/ApiClient'
import type { Notification, NotificationMarkAllReadResult } from '@/types/notifications/responses/notifications.response.types'

export class NotificationsApiClient extends ApiClient {
  getUnreadNotifications(): Promise<Notification[]> { return this.get<Notification[]>('/notifications') }
  markAsRead(id: number): Promise<void> { return this.post<void>(`/notifications/${id}/read`) }
  markAllAsRead(): Promise<NotificationMarkAllReadResult> { return this.post<NotificationMarkAllReadResult>('/notifications/read-all') }
}

export const notificationsApiClient = new NotificationsApiClient()
