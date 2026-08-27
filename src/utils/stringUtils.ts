export function getUserInitial(username: string | null | undefined): string {
  return username?.charAt(0).toUpperCase() ?? '?'
}
