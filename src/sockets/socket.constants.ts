export const presenceActions = {
  enter: 'enter',
  leave: 'leave',
} as const

export const presenceSocketEvents = {
  update: 'page_presence',
  subscribe: 'page_presence_subscribe',
} as const
