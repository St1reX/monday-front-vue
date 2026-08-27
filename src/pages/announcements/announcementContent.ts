export function sanitizeAnnouncementContent(content: string): string {
  const template = document.createElement('template')
  const allowedTags = new Set([
    'A',
    'B',
    'BR',
    'EM',
    'I',
    'LI',
    'OL',
    'P',
    'S',
    'STRONG',
    'U',
    'UL',
  ])

  template.innerHTML = content
  sanitizeNode(template.content, allowedTags)

  return template.innerHTML
}

export function getPlainTextFromHtml(content: string): string {
  const template = document.createElement('template')
  template.innerHTML = content

  return (template.content.textContent ?? '').trim()
}

function sanitizeNode(node: Node, allowedTags: Set<string>): void {
  Array.from(node.childNodes).forEach((child) => {
    if (child.nodeType === Node.TEXT_NODE) {
      return
    }

    if (!(child instanceof HTMLElement)) {
      child.remove()
      return
    }

    if (child.tagName === 'SCRIPT' || child.tagName === 'STYLE') {
      child.remove()
      return
    }

    if (!allowedTags.has(child.tagName)) {
      sanitizeNode(child, allowedTags)
      child.replaceWith(...Array.from(child.childNodes))
      return
    }

    Array.from(child.attributes).forEach((attribute) => {
      const isAllowedHref = child.tagName === 'A' && attribute.name === 'href'
      if (!isAllowedHref) {
        child.removeAttribute(attribute.name)
      }
    })

    if (child.tagName === 'A') {
      const href = child.getAttribute('href') ?? ''
      if (!href.startsWith('http://') && !href.startsWith('https://') && !href.startsWith('/')) {
        child.removeAttribute('href')
      }

      child.setAttribute('target', '_blank')
      child.setAttribute('rel', 'noopener noreferrer')
    }

    sanitizeNode(child, allowedTags)
  })
}
