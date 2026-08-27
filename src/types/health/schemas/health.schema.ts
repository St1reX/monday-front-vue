import { z } from 'zod'

export const healthComponentStatusSchema = z.enum(['ok', 'error'])

export const healthLiveResponseSchema = z.object({
  status: healthComponentStatusSchema,
})

export const healthReadyResponseSchema = healthLiveResponseSchema.extend({
  components: z.object({
    database: healthComponentStatusSchema,
    redis: healthComponentStatusSchema,
  }),
})
