<script setup lang="ts">
import { inject, proxyRefs } from 'vue'
import { Pencil, Search, Trash2 } from '@lucide/vue'
import Button from 'primevue/button'
import Checkbox from 'primevue/checkbox'
import Column from 'primevue/column'
import DataTable from 'primevue/datatable'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import Tag from 'primevue/tag'

import { adminPermissionsKey } from './composables/adminPermissions.context'

const permissionsState = inject(adminPermissionsKey)
if (!permissionsState) throw new Error('Brak stanu uprawnień.')
const permissions = proxyRefs(permissionsState)
</script>

<template>
  <section class="permissions-workspace">
    <div class="permissions-list">
      <div class="permissions-list__heading"><div><p>Konfiguracja dostępu</p><h2>Role</h2></div><label><Search :size="16" /><InputText v-model="permissions.roleSearch" placeholder="Szukaj roli" /></label></div>
      <DataTable v-model:selection="permissions.selectedRole" :value="permissions.filteredRoles" :loading="permissions.isLoading" data-key="id" selection-mode="single" responsive-layout="scroll">
        <Column field="name" header="Rola" /><Column field="slug" header="Slug" /><Column header="Moduły"><template #body="{ data }"><Tag :value="`${data.moduleAccesses.length} modułów`" severity="secondary" /></template></Column>
        <template #empty><div class="permissions-empty">Nie znaleziono ról.</div></template>
      </DataTable>
    </div>
    <aside class="permissions-details">
      <template v-if="permissions.selectedRole">
        <div><p>Wybrana rola</p><h2>{{ permissions.selectedRole.name }}</h2><span>{{ permissions.selectedRole.slug }}</span><p v-if="permissions.selectedRole.description" class="role-description">{{ permissions.selectedRole.description }}</p></div>
        <section><h3>Moduły <Tag :value="`${permissions.selectedRole.moduleAccesses.length} / ${permissions.options.modules.length}`" severity="secondary" /></h3><div class="permissions-tags"><Tag v-for="access in permissions.selectedRole.moduleAccesses" :key="access.id" :value="`${access.name}: ${access.accessLevel}`" severity="secondary" /><span v-if="!permissions.selectedRole.moduleAccesses.length">Brak przypisanych modułów</span></div></section>
        <footer><Button label="Edytuj" severity="secondary" outlined @click="permissions.openEditRoleDialog(permissions.selectedRole)"><template #icon><Pencil :size="15" /></template></Button><Button severity="danger" outlined aria-label="Usuń rolę" @click="permissions.confirmDeleteRole(permissions.selectedRole)"><template #icon><Trash2 :size="15" /></template></Button></footer>
      </template>
      <div v-else class="permissions-empty">Wybierz rolę z tabeli.</div>
    </aside>
  </section>

  <Dialog v-model:visible="permissions.roleDialogVisible" modal :header="permissions.editedRole ? `Rola: ${permissions.editedRole.name}` : 'Nowa rola'" :style="{ width: 'min(900px, 96vw)' }">
    <form class="permission-form" @submit.prevent="permissions.saveRole">
      <div class="form-grid"><label><span>Nazwa</span><InputText v-model="permissions.roleForm.name" fluid /></label><label><span>Slug</span><InputText v-model="permissions.roleForm.slug" fluid /></label></div>
      <label><span>Opis</span><InputText v-model="permissions.roleForm.description" fluid /></label>
      <section class="form-section"><h3>Moduły</h3><div v-for="module in permissions.options.modules" :key="module.id" class="access-row"><Checkbox :model-value="Boolean(permissions.roleForm.moduleLevels[module.id])" binary @update:model-value="permissions.toggleModule(module.id, $event)" /><strong>{{ module.name }}</strong><Select v-if="permissions.roleForm.moduleLevels[module.id]" v-model="permissions.roleForm.moduleLevels[module.id]" :options="permissions.levelOptions" option-label="label" option-value="value" /></div></section>
      <footer><Button type="button" label="Anuluj" severity="secondary" text @click="permissions.roleDialogVisible = false" /><Button type="submit" :label="permissions.editedRole ? 'Zapisz rolę' : 'Utwórz rolę'" :loading="permissions.isSaving" /></footer>
    </form>
  </Dialog>
</template>
