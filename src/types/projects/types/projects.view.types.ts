import type { z } from 'zod'

import type { projectTaskFormSchema } from '@/types/projects/schemas/projects.schema'

export type ProjectTaskFormValues = z.infer<typeof projectTaskFormSchema>
