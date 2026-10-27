<script setup lang="ts">
import { computed, inject, proxyRefs, ref } from 'vue'
import { KeyRound, Pencil, Search, Trash2 } from '@lucide/vue'
import Button from 'primevue/button'
import Checkbox from 'primevue/checkbox'
import Column from 'primevue/column'
import ContextMenu from 'primevue/contextmenu'
import DataTable from 'primevue/datatable'
import type { DataTableRowContextMenuEvent } from 'primevue/datatable'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import type { MenuItem } from 'primevue/menuitem'
import Password from 'primevue/password'
import Select from 'primevue/select'
import Tag from 'primevue/tag'

import { getDepartmentBadgeStyle } from '@/utils/styles/departmentColor'
import type { PermissionDepartment, PermissionUser } from '@/types/globals/types/permissions.types'
import { adminPermissionsKey } from './composables/useAdminPermissions'

const permissionsState = inject(adminPermissionsKey)
if (!permissionsState) throw new Error('Brak stanu uprawnień.')
const permissions = proxyRefs(permissionsState)
const contextMenu = ref<InstanceType<typeof ContextMenu> | null>(null)
const contextMenuUser = ref<PermissionUser | null>(null)

const allDepartmentsSelected = computed(
  () =>
    permissions.options.departments.length > 0 &&
    permissions.userDepartmentFilter.length === permissions.options.departments.length,
)
const departmentsSelectionIndeterminate = computed(
  () => permissions.userDepartmentFilter.length > 0 && !allDepartmentsSelected.value,
)
const departmentFilterLabel = computed(() => {
  if (permissions.userDepartmentFilter.length === 0) return ''

  const firstDepartmentId = permissions.userDepartmentFilter[0]
  const firstDepartment = permissions.options.departments.find(
    (department) => department.id === firstDepartmentId,
  )
  const firstDepartmentName = firstDepartment?.name ?? String(firstDepartmentId)

  return permissions.userDepartmentFilter.length > 1
    ? `${firstDepartmentName} (+${permissions.userDepartmentFilter.length - 1})`
    : firstDepartmentName
})

const contextMenuItems = computed<MenuItem[]>(() => [
  {
    label: 'Edytuj użytkownika',
    command: () => {
      if (contextMenuUser.value) permissions.openEditUserDialog(contextMenuUser.value)
    },
  },
  {
    label: 'Zmień hasło',
    command: () => {
      if (contextMenuUser.value) permissions.openPasswordDialog(contextMenuUser.value)
    },
  },
  {
    label: 'Usuń użytkownika',
    command: () => {
      if (contextMenuUser.value) permissions.confirmDeleteUser(contextMenuUser.value)
    },
  },
])

function departmentBadgeStyle(name: string): Record<string, string> {
  return getDepartmentBadgeStyle(permissions.options.departments.find((department) => department.name === name)?.color)
}

function openContextMenu(event: DataTableRowContextMenuEvent): void {
  const user = event.data as PermissionUser
  permissions.selectedUser = user
  contextMenuUser.value = user
  contextMenu.value?.show(event.originalEvent)
}

function isDepartmentSelected(department: PermissionDepartment): boolean {
  return permissions.userDepartmentFilter.includes(department.id)
}

function toggleAllDepartments(selected: boolean): void {
  permissions.userDepartmentFilter = selected
    ? permissions.options.departments.map((department) => department.id)
    : []
}
</script>

<template>
  <section class="permissions-workspace">
    <div class="permissions-list">
      <div class="permissions-list__heading">
        <div><p>Kontrola dostępu</p><h2>Użytkownicy</h2></div>
        <div class="permissions-list__filters">
          <label>
            <Search :size="16" />
            <InputText v-model="permissions.userSearch" placeholder="Szukaj użytkownika lub roli" />
          </label>
          <Select
            v-model="permissions.userDepartmentFilter"
            :options="permissions.options.departments"
            option-label="name"
            option-value="id"
            placeholder="Wszystkie działy"
            multiple
            show-clear
          >
            <template #header>
              <div class="permissions-department-filter__header">
                <Checkbox
                  :model-value="allDepartmentsSelected"
                  binary
                  :indeterminate="departmentsSelectionIndeterminate"
                  label="Wybierz wszystkie"
                  @update:model-value="toggleAllDepartments"
                />
              </div>
            </template>
            <template #value="slotProps">
              <span>{{ departmentFilterLabel || slotProps.placeholder }}</span>
            </template>
            <template #option="slotProps">
              <div class="permissions-department-filter__option">
                <Checkbox
                  :model-value="isDepartmentSelected(slotProps.option)"
                  binary
                  :tabindex="-1"
                  readonly
                />
                <span>{{ slotProps.option.name }}</span>
              </div>
            </template>
          </Select>
        </div>
      </div>
      <DataTable v-model:selection="permissions.selectedUser" :value="permissions.filteredUsers" :loading="permissions.isLoading" data-key="id" selection-mode="single" responsive-layout="scroll" @row-contextmenu="openContextMenu">
        <Column field="username" header="Użytkownik" />
        <Column header="Rola"><template #body="{ data }"><Tag :value="data.role?.name ?? 'Brak roli'" :severity="data.role ? 'secondary' : 'danger'" /></template></Column>
        <Column header="Działy"><template #body="{ data }"><Tag :value="`${data.departmentAccesses.length} działów`" severity="info" /></template></Column>
        <template #empty><div class="permissions-empty">Nie znaleziono użytkowników.</div></template>
      </DataTable>
    </div>
    <aside class="permissions-details">
      <template v-if="permissions.selectedUser">
        <header class="permissions-details__header">
          <p>Wybrany użytkownik</p>
          <h2>{{ permissions.selectedUser.username }}</h2>
          <Tag :value="permissions.selectedUser.role?.name ?? 'Brak roli'" :severity="permissions.selectedUser.role ? 'secondary' : 'danger'" />
        </header>
        <section class="permissions-details__section">
          <h3>Działy <Tag :value="`${permissions.selectedUser.departmentAccesses.length} / ${permissions.options.departments.length}`" severity="info" /></h3>
          <div class="permissions-tags">
            <Tag v-for="access in permissions.selectedUser.departmentAccesses" :key="access.id" :value="access.name" :style="departmentBadgeStyle(access.name)" />
            <span v-if="!permissions.selectedUser.departmentAccesses.length">Brak przypisanych działów</span>
          </div>
        </section>
        <footer class="permissions-details__actions"><Button label="Edytuj" severity="secondary" outlined @click="permissions.openEditUserDialog(permissions.selectedUser)"><template #icon><Pencil :size="15" /></template></Button><Button label="Hasło" severity="secondary" outlined @click="permissions.openPasswordDialog(permissions.selectedUser)"><template #icon><KeyRound :size="15" /></template></Button><Button severity="danger" outlined aria-label="Usuń użytkownika" @click="permissions.confirmDeleteUser(permissions.selectedUser)"><template #icon><Trash2 :size="15" /></template></Button></footer>
      </template>
      <div v-else class="permissions-empty">Wybierz użytkownika z tabeli.</div>
    </aside>
  </section>

  <ContextMenu ref="contextMenu" :model="contextMenuItems" class="permissions-context-menu">
    <template #item="{ item, props }">
      <a v-bind="props.action" class="permissions-context-menu__item" :class="{ 'is-danger': item.label === 'Usuń użytkownika' }">
        <Pencil v-if="item.label === 'Edytuj użytkownika'" :size="15" />
        <KeyRound v-else-if="item.label === 'Zmień hasło'" :size="15" />
        <Trash2 v-else :size="15" />
        <span>{{ item.label }}</span>
      </a>
    </template>
  </ContextMenu>

  <Dialog v-model:visible="permissions.userDialogVisible" modal :header="permissions.editedUser ? `Użytkownik: ${permissions.editedUser.username}` : 'Nowy użytkownik'" :style="{ width: 'min(760px, 96vw)' }">
    <form class="permission-form" @submit.prevent="permissions.saveUser">
      <div class="form-grid"><label><span>Nazwa użytkownika</span><InputText v-model="permissions.userForm.username" fluid /></label><label v-if="!permissions.editedUser"><span>Hasło</span><Password v-model="permissions.userForm.password" :feedback="false" toggle-mask fluid /></label><label><span>Rola</span><Select v-model="permissions.userForm.roleId" :options="permissions.options.roles" option-label="name" option-value="id" placeholder="Wybierz rolę" fluid /></label></div>
      <section class="form-section"><h3>Działy</h3><div v-for="department in permissions.options.departments" :key="department.id" class="access-row"><Checkbox :model-value="permissions.userForm.departmentIds.has(department.id)" binary @update:model-value="permissions.toggleDepartment(department.id, $event)" /><strong>{{ department.name }}</strong></div></section>
      <footer><Button type="button" label="Anuluj" severity="secondary" text @click="permissions.userDialogVisible = false" /><Button type="submit" :label="permissions.editedUser ? 'Zapisz użytkownika' : 'Utwórz użytkownika'" :loading="permissions.isSaving" /></footer>
    </form>
  </Dialog>

  <Dialog v-model:visible="permissions.passwordDialogVisible" modal header="Zmień hasło" :style="{ width: 'min(420px, 96vw)' }"><form class="permission-form" @submit.prevent="permissions.savePassword"><label><span>Nowe hasło</span><Password v-model="permissions.password" :feedback="false" toggle-mask fluid /></label><footer><Button type="button" label="Anuluj" severity="secondary" text @click="permissions.passwordDialogVisible = false" /><Button type="submit" label="Zapisz hasło" :loading="permissions.isSaving" /></footer></form></Dialog>
</template>
