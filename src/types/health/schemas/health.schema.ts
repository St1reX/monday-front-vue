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

export const healthStatusResponseSchema = healthReadyResponseSchema.extend({
  components: healthReadyResponseSchema.shape.components.extend({
    socketIo: healthComponentStatusSchema,
  }),
  uptimeSeconds: z.number().int().nonnegative(),
  checkedAt: z.string().datetime(),
})
