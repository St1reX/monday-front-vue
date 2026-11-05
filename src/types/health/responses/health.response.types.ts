import type { z } from 'zod'

import type {
  healthComponentStatusSchema,
  healthLiveResponseSchema,
  healthReadyResponseSchema,
  healthStatusResponseSchema,
} from '@/types/health/schemas/health.schema'

export type HealthComponentStatus = z.infer<typeof healthComponentStatusSchema>

export type HealthLiveResponse = z.infer<typeof healthLiveResponseSchema>

export type HealthReadyResponse = z.infer<typeof healthReadyResponseSchema>

export type HealthStatusResponse = z.infer<typeof healthStatusResponseSchema>
