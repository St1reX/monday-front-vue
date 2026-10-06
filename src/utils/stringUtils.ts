export function getUserInitial(username: string | null | undefined): string {
  return username?.charAt(0).toUpperCase() ?? '?'
}

export function getUserAcronym(username: string | null | undefined): string {
  const words = username?.trim().split(/\s+/).filter(Boolean) ?? []

  return words.length ? words.slice(0, 2).map(getUserInitial).join('') : '?'
}

export function escapeHtml(value: unknown): string {
  return String(value ?? '').replace(/[&<>'"]/g, (character) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;',
    }

    return entities[character] ?? character
  })
}

export function normalizeSearchText(value: unknown): string {
  return String(value ?? '')
    .toLocaleLowerCase('pl-PL')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
}
