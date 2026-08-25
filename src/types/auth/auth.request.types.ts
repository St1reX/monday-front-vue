import type { z } from 'zod'

import type { authCredentialsSchema, registerFormSchema } from './auth.schema'

export type LoginInput = z.infer<typeof authCredentialsSchema>

export type RegisterInput = LoginInput

export type RegisterFormInput = z.infer<typeof registerFormSchema>
