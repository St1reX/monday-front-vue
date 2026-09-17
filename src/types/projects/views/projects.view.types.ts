import type { z } from 'zod'

import type { projectFormSchema } from '@/types/projects/schemas/projects.schema'

export type ProjectFormValues = z.infer<typeof projectFormSchema>
