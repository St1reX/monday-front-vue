export const shortageSourceCodes = {
  browserApp: 'browser app',
  mobileApp: 'mobile app',
} as const

export type ShortageSourceCode = (typeof shortageSourceCodes)[keyof typeof shortageSourceCodes]
