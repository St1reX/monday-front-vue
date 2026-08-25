export function normalizeRoomValue(value: string | null | undefined): string {
  return String(value || '')
    .trim()
    .toLowerCase()
}

export function pageRoom(page: string): string {
  return `presence:page:${normalizeRoomValue(page)}`
}

export function tabRoom(tab: string): string {
  return `presence:tab:${normalizeRoomValue(tab)}`
}

export function viewRoom(page: string, tab: string): string {
  return `presence:view:${normalizeRoomValue(page)}:${normalizeRoomValue(tab)}`
}

export function userRoom(userId: number): string {
  return `user:${userId}`
}

export function departmentPage(department: string, page: string): string {
  return `${normalizeRoomValue(department)}-${normalizeRoomValue(page)}`
}

export function presenceRooms(page: string, tab: string): string[] {
  return [pageRoom(page), tabRoom(tab), viewRoom(page, tab)]
}
