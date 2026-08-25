import { z } from 'zod'

export const authCredentialsSchema = z.object({
  username: z.string().trim().min(1, 'Login jest wymagany'),
  password: z.string().min(4, 'Hasło musi mieć minimum 4 znaki'),
})

export const registerFormSchema = authCredentialsSchema
  .extend({
    confirmPassword: z.string().min(1, 'Potwierdzenie hasła jest wymagane'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Hasła muszą być identyczne',
  })
