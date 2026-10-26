import { computed, onMounted, reactive, ref, type InjectionKey } from 'vue'

import { permissionsApiClient } from '@/api/permissions/PermissionsApiClient'
import { accessLevelLabels, accessLevels, type AccessLevel } from '@/constants/accessLevels'
import { useAnimatedNumber } from '@/composables/ui/useAnimatedNumber'
import { useAppConfirm } from '@/composables/ui/feedback/useAppConfirm'
import { useAppToast } from '@/composables/ui/feedback/useAppToast'
import type {
  PermissionAccessOptions,
  PermissionRole,
  PermissionRoleInput,
  PermissionUser,
  PermissionUserInput,
} from '@/types/globals/types/permissions.types'

export function useAdminPermissions() {
  const toast = useAppToast()
  const confirm = useAppConfirm()
  const users = ref<PermissionUser[]>([])
  const roles = ref<PermissionRole[]>([])
  const options = ref<PermissionAccessOptions>({ departments: [], modules: [], roles: [] })
  const userSearch = ref('')
  const userDepartmentFilter = ref<number[]>([])
  const roleSearch = ref('')
  const isLoading = ref(true)
  const isSaving = ref(false)
  const userDialogVisible = ref(false)
  const roleDialogVisible = ref(false)
  const passwordDialogVisible = ref(false)
  const editedUser = ref<PermissionUser | null>(null)
  const editedRole = ref<PermissionRole | null>(null)
  const selectedUser = ref<PermissionUser | null>(null)
  const selectedRole = ref<PermissionRole | null>(null)
  const password = ref('')
  const userForm = reactive({
    username: '',
    password: '',
    roleId: null as number | null,
    departmentIds: new Set<number>(),
  })
  const roleForm = reactive({
    slug: '',
    name: '',
    description: '',
    moduleLevels: {} as Record<number, AccessLevel>,
  })

  const levelOptions = Object.values(accessLevels).map((value) => ({
    label: accessLevelLabels[value],
    value,
  }))
  const filteredUsers = computed(() => {
    const phrase = userSearch.value.trim().toLocaleLowerCase('pl-PL')

    return users.value.filter((user) => {
      const matchesSearch = !phrase || [user.username, user.role?.name ?? '']
        .some((value) => value.toLocaleLowerCase('pl-PL').includes(phrase))
      const matchesDepartment = userDepartmentFilter.value.length === 0 || user.departmentAccesses
        .some((access) => userDepartmentFilter.value.includes(access.id))

      return matchesSearch && matchesDepartment
    })
  })
  const filteredRoles = computed(() =>
    filterByName(roles.value, roleSearch.value, (role) => role.name),
  )
  const usersWithAllDepartments = computed(
    () =>
      users.value.filter(
        (user) => user.departmentAccesses.length === options.value.departments.length,
      ).length,
  )
  const animatedUsersCount = useAnimatedNumber(computed(() => users.value.length))
  const animatedRolesCount = useAnimatedNumber(computed(() => roles.value.length))
  const animatedFullDepartmentsCount = useAnimatedNumber(usersWithAllDepartments)

  onMounted(() => {
    void loadData()
  })

  async function loadData(): Promise<void> {
    isLoading.value = true
    try {
      const [loadedOptions, loadedUsers, loadedRoles] = await Promise.all([
        permissionsApiClient.getAccessOptions(),
        permissionsApiClient.getUsers(),
        permissionsApiClient.getRoles(),
      ])
      options.value = loadedOptions
      users.value = loadedUsers
      roles.value = loadedRoles
      selectedUser.value = loadedUsers[0] ?? null
      selectedRole.value = loadedRoles[0] ?? null
    } finally {
      isLoading.value = false
    }
  }

  function openCreateUserDialog(): void {
    editedUser.value = null
    resetUserForm()
    userDialogVisible.value = true
  }

  function openEditUserDialog(user: PermissionUser): void {
    editedUser.value = user
    resetUserForm()
    userForm.username = user.username
    userForm.roleId = user.role?.id ?? null
    userForm.departmentIds = new Set(user.departmentAccesses.map((access) => access.id))
    userDialogVisible.value = true
  }

  function openCreateRoleDialog(): void {
    editedRole.value = null
    resetRoleForm()
    roleDialogVisible.value = true
  }

  function openEditRoleDialog(role: PermissionRole): void {
    editedRole.value = role
    resetRoleForm()
    roleForm.slug = role.slug
    roleForm.name = role.name
    roleForm.description = role.description ?? ''
    role.moduleAccesses.forEach((access) => {
      roleForm.moduleLevels[access.id] = access.accessLevel
    })
    roleDialogVisible.value = true
  }

  function resetUserForm(): void {
    userForm.username = ''
    userForm.password = ''
    userForm.roleId = options.value.roles[0]?.id ?? null
    userForm.departmentIds = new Set()
  }

  function resetRoleForm(): void {
    roleForm.slug = ''
    roleForm.name = ''
    roleForm.description = ''
    roleForm.moduleLevels = {}
  }

  function toggleDepartment(departmentId: number, enabled: boolean): void {
    if (enabled) userForm.departmentIds.add(departmentId)
    else userForm.departmentIds.delete(departmentId)
    userForm.departmentIds = new Set(userForm.departmentIds)
  }

  function toggleModule(moduleId: number, enabled: boolean): void {
    if (enabled) roleForm.moduleLevels[moduleId] = accessLevels.read
    else delete roleForm.moduleLevels[moduleId]
  }

  async function saveUser(): Promise<void> {
    if (!userForm.username.trim() || !userForm.roleId || (!editedUser.value && userForm.password.length < 4)) {
      toast.warning('Uzupełnij nazwę użytkownika, rolę i hasło (minimum 4 znaki).')
      return
    }

    isSaving.value = true
    try {
      const input: PermissionUserInput = {
        username: userForm.username.trim(),
        roleId: userForm.roleId,
        departmentAccesses: [...userForm.departmentIds].map((departmentId) => ({ departmentId })),
      }
      const isEditing = Boolean(editedUser.value)
      const user = editedUser.value
        ? await permissionsApiClient.updateUser(editedUser.value.id, input)
        : await permissionsApiClient.createUser({ ...input, password: userForm.password })
      replaceUser(user)
      selectedUser.value = user
      userDialogVisible.value = false
      toast.success(isEditing ? 'Użytkownik został zapisany.' : 'Użytkownik został utworzony.')
    } finally {
      isSaving.value = false
    }
  }

  async function saveRole(): Promise<void> {
    if (!roleForm.slug.trim() || !roleForm.name.trim()) {
      toast.warning('Uzupełnij slug i nazwę roli.')
      return
    }

    isSaving.value = true
    try {
      const input: PermissionRoleInput = {
        slug: roleForm.slug.trim(),
        name: roleForm.name.trim(),
        description: roleForm.description.trim() || null,
        moduleAccesses: Object.entries(roleForm.moduleLevels).map(([moduleId, accessLevel]) => ({
          moduleId: Number(moduleId),
          accessLevel,
        })),
      }
      const isEditing = Boolean(editedRole.value)
      const role = editedRole.value
        ? await permissionsApiClient.updateRole(editedRole.value.id, input)
        : await permissionsApiClient.createRole(input)
      replaceRole(role)
      selectedRole.value = role
      options.value.roles = roles.value.map(({ id, slug, name }) => ({ id, slug, name }))
      roleDialogVisible.value = false
      toast.success(isEditing ? 'Rola została zapisana.' : 'Rola została utworzona.')
    } finally {
      isSaving.value = false
    }
  }

  function openPasswordDialog(user: PermissionUser): void {
    editedUser.value = user
    password.value = ''
    passwordDialogVisible.value = true
  }

  async function savePassword(): Promise<void> {
    if (!editedUser.value || password.value.length < 4) {
      toast.warning('Hasło musi mieć co najmniej 4 znaki.')
      return
    }

    isSaving.value = true
    try {
      await permissionsApiClient.updatePassword(editedUser.value.id, password.value)
      passwordDialogVisible.value = false
      toast.success('Hasło zostało zmienione.')
    } finally {
      isSaving.value = false
    }
  }

  function confirmDeleteUser(user: PermissionUser): void {
    confirm.require({
      header: 'Usunąć użytkownika?',
      message: `Konto „${user.username}” zostanie usunięte.`,
      acceptLabel: 'Usuń',
      accept: async () => {
        await permissionsApiClient.deleteUser(user.id)
        users.value = users.value.filter((item) => item.id !== user.id)
        if (selectedUser.value?.id === user.id) selectedUser.value = users.value[0] ?? null
        toast.success('Użytkownik został usunięty.')
      },
    })
  }

  function confirmDeleteRole(role: PermissionRole): void {
    confirm.require({
      header: 'Usunąć rolę?',
      message: `Rola „${role.name}” zostanie usunięta. Roli przypisanej do użytkowników nie można usunąć.`,
      acceptLabel: 'Usuń',
      accept: async () => {
        await permissionsApiClient.deleteRole(role.id)
        roles.value = roles.value.filter((item) => item.id !== role.id)
        options.value.roles = options.value.roles.filter((item) => item.id !== role.id)
        if (selectedRole.value?.id === role.id) selectedRole.value = roles.value[0] ?? null
        toast.success('Rola została usunięta.')
      },
    })
  }

  function replaceUser(user: PermissionUser): void {
    const index = users.value.findIndex((item) => item.id === user.id)
    if (index === -1) users.value.push(user)
    else users.value.splice(index, 1, user)
    users.value.sort((left, right) => left.username.localeCompare(right.username, 'pl'))
  }

  function replaceRole(role: PermissionRole): void {
    const index = roles.value.findIndex((item) => item.id === role.id)
    if (index === -1) roles.value.push(role)
    else roles.value.splice(index, 1, role)
    roles.value.sort((left, right) => left.name.localeCompare(right.name, 'pl'))
  }

  return {
    animatedFullDepartmentsCount,
    animatedRolesCount,
    animatedUsersCount,
    confirmDeleteRole,
    confirmDeleteUser,
    editedRole,
    editedUser,
    filteredRoles,
    filteredUsers,
    isLoading,
    isSaving,
    levelOptions,
    openCreateRoleDialog,
    openCreateUserDialog,
    openEditRoleDialog,
    openEditUserDialog,
    openPasswordDialog,
    options,
    password,
    passwordDialogVisible,
    roleDialogVisible,
    roleForm,
    roleSearch,
    savePassword,
    saveRole,
    saveUser,
    selectedRole,
    selectedUser,
    toggleDepartment,
    toggleModule,
    userDialogVisible,
    userDepartmentFilter,
    userForm,
    userSearch,
  }
}

export type AdminPermissions = ReturnType<typeof useAdminPermissions>

export const adminPermissionsKey: InjectionKey<AdminPermissions> = Symbol('adminPermissions')

function filterByName<T>(items: T[], search: string, getName: (item: T) => string): T[] {
  const phrase = search.trim().toLocaleLowerCase('pl-PL')

  return phrase
    ? items.filter((item) => getName(item).toLocaleLowerCase('pl-PL').includes(phrase))
    : items
}
