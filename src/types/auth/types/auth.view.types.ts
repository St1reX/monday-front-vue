import type { z } from 'zod'

import type { changePasswordFormSchema, registerFormSchema } from '@/types/auth/schemas/auth.schema'

export type RegisterFormInput = z.infer<typeof registerFormSchema>

export type ChangePasswordFormInput = z.infer<typeof changePasswordFormSchema>
