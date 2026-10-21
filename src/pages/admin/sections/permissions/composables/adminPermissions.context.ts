import type { InjectionKey } from 'vue'

import { useAdminPermissions } from './useAdminPermissions'

export type AdminPermissions = ReturnType<typeof useAdminPermissions>

export const adminPermissionsKey: InjectionKey<AdminPermissions> = Symbol('adminPermissions')
