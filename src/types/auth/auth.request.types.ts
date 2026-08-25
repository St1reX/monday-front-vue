import type { z } from 'zod'

import type { authCredentialsSchema } from './auth.schema'

export type LoginInput = z.infer<typeof authCredentialsSchema>

export type RegisterInput = LoginInput
