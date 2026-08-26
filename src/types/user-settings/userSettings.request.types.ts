import type { z } from 'zod'

import type { saveUserSettingSchema } from './userSettings.schema'

export type SaveUserSettingInput = z.infer<typeof saveUserSettingSchema>
