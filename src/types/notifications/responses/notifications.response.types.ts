export type NotificationType = 'info' | 'success' | 'warning' | 'error'

export type Notification = {
  id: number
  title: string
  message: string
  link: string | null
  type: NotificationType
  createdAt: string
}

export type NotificationMarkAllReadResult = { marked: number }
