import { z } from 'zod'

import { announcementReactionValues } from '@/constants/announcements/announcements.const'

export const announcementFormSchema = z.object({
  id: z.number().int().positive().optional(),
  title: z.string().trim().min(1, 'Podaj tytuł ogłoszenia.'),
  content: z.string().trim().min(1, 'Podaj treść ogłoszenia.'),
  targetUserIds: z.array(z.number().int().positive()).default([]),
})

export const announcementInputSchema = announcementFormSchema.omit({ id: true })

export const announcementCommentSchema = z.object({
  comment: z
    .string()
    .trim()
    .min(1, 'Komentarz nie może być pusty.')
    .max(1000, 'Komentarz może mieć maksymalnie 1000 znaków.'),
  parentCommentId: z.number().int().positive().nullable().optional(),
})

export const announcementReactionSchema = z.object({
  reaction: z.enum(announcementReactionValues),
})
