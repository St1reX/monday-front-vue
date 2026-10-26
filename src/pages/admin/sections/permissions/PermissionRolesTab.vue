<script setup lang="ts">
import { computed, inject, proxyRefs, ref } from 'vue'
import { Pencil, Search, Trash2 } from '@lucide/vue'
import Button from 'primevue/button'
import Checkbox from 'primevue/checkbox'
import Column from 'primevue/column'
import ContextMenu from 'primevue/contextmenu'
import DataTable from 'primevue/datatable'
import type { DataTableRowContextMenuEvent } from 'primevue/datatable'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import type { MenuItem } from 'primevue/menuitem'
import Select from 'primevue/select'
import Tag from 'primevue/tag'

import { accessLevelLabels } from '@/constants/accessLevels'
import type { PermissionRole } from '@/types/globals/types/permissions.types'
import { adminPermissionsKey } from './composables/useAdminPermissions'

const permissionsState = inject(adminPermissionsKey)
if (!permissionsState) throw new Error('Brak stanu uprawnień.')
const permissions = proxyRefs(permissionsState)
const contextMenu = ref<InstanceType<typeof ContextMenu> | null>(null)
const contextMenuRole = ref<PermissionRole | null>(null)

const contextMenuItems = computed<MenuItem[]>(() => [
  {
    label: 'Edytuj rolę',
    disabled: isAdministratorRole(contextMenuRole.value),
    command: () => {
      if (contextMenuRole.value && !isAdministratorRole(contextMenuRole.value)) {
        permissions.openEditRoleDialog(contextMenuRole.value)
      }
    },
  },
  {
    label: 'Usuń rolę',
    disabled: isAdministratorRole(contextMenuRole.value),
    command: () => {
      if (contextMenuRole.value && !isAdministratorRole(contextMenuRole.value)) {
        permissions.confirmDeleteRole(contextMenuRole.value)
      }
    },
  },
])

function isAdministratorRole(role: PermissionRole | null): boolean {
  return role?.slug === 'administrator'
}

function openContextMenu(event: DataTableRowContextMenuEvent): void {
  const role = event.data as PermissionRole
  permissions.selectedRole = role
  contextMenuRole.value = role
  contextMenu.value?.show(event.originalEvent)
}
</script>

<template>
  <section class="permissions-workspace">
    <div class="permissions-list">
      <div class="permissions-list__heading"><div><p>Konfiguracja dostępu</p><h2>Role</h2></div><label><Search :size="16" /><InputText v-model="permissions.roleSearch" placeholder="Szukaj roli" /></label></div>
      <DataTable v-model:selection="permissions.selectedRole" :value="permissions.filteredRoles" :loading="permissions.isLoading" data-key="id" selection-mode="single" responsive-layout="scroll" @row-contextmenu="openContextMenu">
        <Column field="name" header="Rola" /><Column field="slug" header="Slug" /><Column header="Moduły"><template #body="{ data }"><Tag :value="`${data.moduleAccesses.length} modułów`" severity="secondary" /></template></Column>
        <template #empty><div class="permissions-empty">Nie znaleziono ról.</div></template>
      </DataTable>
    </div>
    <aside class="permissions-details">
      <template v-if="permissions.selectedRole">
        <header class="permissions-details__header">
          <p>Wybrana rola</p>
          <h2>{{ permissions.selectedRole.name }}</h2>
          <span class="permissions-details__slug">{{ permissions.selectedRole.slug }}</span>
          <p v-if="permissions.selectedRole.description" class="role-description">{{ permissions.selectedRole.description }}</p>
        </header>
        <section class="permissions-details__section">
          <h3>Moduły <Tag :value="`${permissions.selectedRole.moduleAccesses.length} / ${permissions.options.modules.length}`" severity="secondary" /></h3>
          <div class="permissions-tags">
            <Tag v-for="access in permissions.selectedRole.moduleAccesses.slice(0, 5)" :key="access.id" :value="`${access.name} · ${accessLevelLabels[access.accessLevel]}`" class="permission-module-tag" />
            <Tag v-if="permissions.selectedRole.moduleAccesses.length > 5" :value="`+${permissions.selectedRole.moduleAccesses.length - 5} więcej`" class="permission-module-tag permission-module-tag--more" />
            <span v-if="!permissions.selectedRole.moduleAccesses.length">Brak przypisanych modułów</span>
          </div>
        </section>
        <footer class="permissions-details__actions"><Button label="Edytuj" severity="secondary" outlined :disabled="isAdministratorRole(permissions.selectedRole)" @click="permissions.openEditRoleDialog(permissions.selectedRole)"><template #icon><Pencil :size="15" /></template></Button><Button severity="danger" outlined aria-label="Usuń rolę" :disabled="isAdministratorRole(permissions.selectedRole)" @click="permissions.confirmDeleteRole(permissions.selectedRole)"><template #icon><Trash2 :size="15" /></template></Button></footer>
      </template>
      <div v-else class="permissions-empty">Wybierz rolę z tabeli.</div>
    </aside>
  </section>

  <ContextMenu ref="contextMenu" :model="contextMenuItems" class="permissions-context-menu">
    <template #item="{ item, props }">
      <a v-bind="props.action" class="permissions-context-menu__item" :class="{ 'is-danger': item.label === 'Usuń rolę', 'is-disabled': item.disabled }">
        <Pencil v-if="item.label === 'Edytuj rolę'" :size="15" />
        <Trash2 v-else :size="15" />
        <span>{{ item.label }}</span>
      </a>
    </template>
  </ContextMenu>

  <Dialog v-model:visible="permissions.roleDialogVisible" modal :header="permissions.editedRole ? `Rola: ${permissions.editedRole.name}` : 'Nowa rola'" :style="{ width: 'min(900px, 96vw)' }">
    <form class="permission-form" @submit.prevent="permissions.saveRole">
      <div class="form-grid"><label><span>Nazwa</span><InputText v-model="permissions.roleForm.name" fluid /></label><label><span>Slug</span><InputText v-model="permissions.roleForm.slug" fluid /></label></div>
      <label><span>Opis</span><InputText v-model="permissions.roleForm.description" fluid /></label>
      <section class="form-section"><h3>Moduły</h3><div v-for="module in permissions.options.modules" :key="module.id" class="access-row"><Checkbox :model-value="Boolean(permissions.roleForm.moduleLevels[module.id])" binary @update:model-value="permissions.toggleModule(module.id, $event)" /><strong>{{ module.name }}</strong><Select v-if="permissions.roleForm.moduleLevels[module.id]" v-model="permissions.roleForm.moduleLevels[module.id]" :options="permissions.levelOptions" option-label="label" option-value="value" /></div></section>
      <footer><Button type="button" label="Anuluj" severity="secondary" text @click="permissions.roleDialogVisible = false" /><Button type="submit" :label="permissions.editedRole ? 'Zapisz rolę' : 'Utwórz rolę'" :loading="permissions.isSaving" /></footer>
    </form>
  </Dialog>
</template>
