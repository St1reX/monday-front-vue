import type { z } from 'zod'

import type {
  authCredentialsSchema,
  changePasswordFormSchema,
  changePasswordSchema,
  registerFormSchema,
} from './auth.schema'

export type LoginInput = z.infer<typeof authCredentialsSchema>

export type RegisterInput = LoginInput

export type RegisterFormInput = z.infer<typeof registerFormSchema>

export type ChangePasswordFormInput = z.infer<typeof changePasswordFormSchema>
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>
