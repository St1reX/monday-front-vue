import { z } from 'zod'

export const authCredentialsSchema = z.object({
  username: z.string().trim().min(1, 'Username is required'),
  password: z.string().min(4, 'Password must have at least 4 characters'),
})
