import type { z } from 'zod'

import type { authCredentialsSchema, changePasswordSchema } from '@/types/auth/schemas/auth.schema'

export type LoginInput = z.infer<typeof authCredentialsSchema>

export type RegisterInput = LoginInput

export type ChangePasswordInput = z.infer<typeof changePasswordSchema>
