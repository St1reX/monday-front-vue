import type { z } from 'zod'

import type { saveUserSettingSchema } from '@/types/user-settings/schemas/userSettings.schema'

export type SaveUserSettingInput = z.infer<typeof saveUserSettingSchema>
