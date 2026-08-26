import type { z } from 'zod'

import type {
  changePasswordFormSchema,
  changePasswordSchema,
  saveUserSettingSchema,
} from './userSettings.schema'

export type ChangePasswordFormInput = z.infer<typeof changePasswordFormSchema>
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>
export type SaveUserSettingInput = z.infer<typeof saveUserSettingSchema>
