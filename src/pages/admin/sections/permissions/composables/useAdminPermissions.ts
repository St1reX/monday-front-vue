import { computed, onMounted, reactive, ref, type InjectionKey } from 'vue'

import { permissionsApiClient } from '@/api/permissions/PermissionsApiClient'
import { accessLevelLabels, accessLevels, type AccessLevel } from '@/constants/accessLevels'
import { useAnimatedNumber } from '@/composables/ui/useAnimatedNumber'
import { useAppConfirm } from '@/composables/ui/feedback/useAppConfirm'
import { useAppToast } from '@/composables/ui/feedback/useAppToast'
import type {
  PermissionAccessOptions,
  PermissionUser,
  PermissionUserInput,
} from '@/types/globals/types/permissions.types'

export function useAdminPermissions() {
  const toast = useAppToast()
  const confirm = useAppConfirm()
  const users = ref<PermissionUser[]>([])
  const options = ref<PermissionAccessOptions>({ departments: [], modules: [] })
  const search = ref('')
  const isLoading = ref(true)
  const isSaving = ref(false)
  const dialogVisible = ref(false)
  const passwordDialogVisible = ref(false)
  const editedUser = ref<PermissionUser | null>(null)
  const selectedUser = ref<PermissionUser | null>(null)
  const password = ref('')
  const form = reactive({
    username: '',
    password: '',
    departmentLevels: {} as Record<number, AccessLevel>,
    moduleLevels: {} as Record<number, AccessLevel>,
  })

  const levelOptions = Object.values(accessLevels).map((value) => ({
    label: accessLevelLabels[value],
    value,
  }))
  const filteredUsers = computed(() =>
    filterByName(users.value, userSearch.value, (user) => user.username),
  )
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
  const animatedFullDepartmentsCount = useAnimatedNumber(usersWithAllDepartments)
  const animatedModuleAccessesCount = useAnimatedNumber(assignedModuleAccesses)

  onMounted(() => {
    void loadData()
  })

  async function loadData(): Promise<void> {
    isLoading.value = true
    try {
      const [loadedOptions, loadedUsers] = await Promise.all([
        permissionsApiClient.getAccessOptions(),
        permissionsApiClient.getUsers(),
      ])
      options.value = loadedOptions
      users.value = loadedUsers
      selectedUser.value = loadedUsers[0] ?? null
    } finally {
      isLoading.value = false
    }
  }

  function openCreateDialog(): void {
    editedUser.value = null
    resetForm()
    dialogVisible.value = true
  }

  function openEditDialog(user: PermissionUser): void {
    editedUser.value = user
    resetForm()
    form.username = user.username
    user.departmentAccesses.forEach((access) => {
      form.departmentLevels[access.id] = access.accessLevel
    })
    user.moduleAccesses.forEach((access) => {
      form.moduleLevels[access.id] = access.accessLevel
    })
    dialogVisible.value = true
  }

  function resetForm(): void {
    form.username = ''
    form.password = ''
    form.departmentLevels = {}
    form.moduleLevels = {}
  }

  function toggleAccess(target: Record<number, AccessLevel>, id: number, enabled: boolean): void {
    if (enabled) target[id] = accessLevels.read
    else delete target[id]
  }

  function createAccessInput(): PermissionUserInput {
    return {
      username: form.username.trim(),
      departmentAccesses: Object.entries(form.departmentLevels).map(
        ([departmentId, accessLevel]) => ({ departmentId: Number(departmentId), accessLevel }),
      ),
      moduleAccesses: Object.entries(form.moduleLevels).map(([moduleId, accessLevel]) => ({
        moduleId: Number(moduleId),
        accessLevel,
      })),
    }
  }

  async function saveUser(): Promise<void> {
    if (!form.username.trim() || (!editedUser.value && form.password.length < 4)) {
      toast.warning('Uzupełnij nazwę użytkownika i hasło (minimum 4 znaki).')
      return
    }
    isSaving.value = true
    try {
      const input = createAccessInput()
      const isEditing = Boolean(editedUser.value)
      const user = editedUser.value
        ? await permissionsApiClient.updateUser(editedUser.value.id, input)
        : await permissionsApiClient.createUser({ ...input, password: form.password })
      const index = users.value.findIndex((item) => item.id === user.id)
      if (index === -1) users.value.push(user)
      else users.value.splice(index, 1, user)
      users.value.sort((left, right) => left.username.localeCompare(right.username, 'pl'))
      selectedUser.value = user
      dialogVisible.value = false
      toast.success(isEditing ? 'Uprawnienia zostały zapisane.' : 'Użytkownik został utworzony.')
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

  function confirmDelete(user: PermissionUser): void {
    confirm.require({
      header: 'Usunąć użytkownika?',
      message: `Konto „${user.username}” wraz z przypisanymi uprawnieniami zostanie usunięte.`,
      acceptLabel: 'Usuń',
      accept: async () => {
        await permissionsApiClient.deleteUser(user.id)
        users.value = users.value.filter((item) => item.id !== user.id)
        if (selectedUser.value?.id === user.id) selectedUser.value = users.value[0] ?? null
        toast.success('Użytkownik został usunięty.')
      },
    })
  }

  function selectUser(user: PermissionUser): void {
    selectedUser.value = user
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
