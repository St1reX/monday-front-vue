export function getInitial(value: string | null | undefined): string {
  const initial = value?.trim().charAt(0)

  return initial ? initial.toLocaleUpperCase('pl-PL') : '?'
}

export function getAcronym(value: string | null | undefined, maxInitials = 2): string {
  const words = value?.trim().split(/[\s-]+/).filter(Boolean) ?? []

  return words.length ? words.slice(0, maxInitials).map(getInitial).join('') : '?'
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
