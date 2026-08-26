import { z } from 'zod'

const avatarMaxSizeBytes = 2 * 1024 * 1024
const allowedAvatarMimeTypes = ['image/jpeg', 'image/png', 'image/webp']

export const avatarFileSchema = z
  .instanceof(File, { message: 'Wybierz plik ze zdjęciem' })
  .refine((file) => allowedAvatarMimeTypes.includes(file.type), {
    message: 'Dozwolone formaty to JPG, PNG albo WEBP',
  })
  .refine((file) => file.size <= avatarMaxSizeBytes, {
    message: 'Zdjęcie może mieć maksymalnie 2 MB',
  })

export const saveUserSettingSchema = z.object({
  key: z.string().trim().min(1, 'Klucz ustawienia jest wymagany').max(100),
  value: z.unknown().nullable(),
})
