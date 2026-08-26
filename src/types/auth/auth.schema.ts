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

export const changePasswordFormSchema = z
  .object({
    currentPassword: z.string().min(1, 'Obecne hasło jest wymagane'),
    newPassword: z.string().min(4, 'Nowe hasło musi mieć minimum 4 znaki'),
    confirmPassword: z.string().min(1, 'Potwierdzenie hasła jest wymagane'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Hasła muszą być identyczne',
  })

export const changePasswordSchema = changePasswordFormSchema.transform((data) => ({
  currentPassword: data.currentPassword,
  newPassword: data.newPassword,
}))
