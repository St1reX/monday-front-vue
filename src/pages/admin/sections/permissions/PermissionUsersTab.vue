<script setup lang="ts">
import { inject, proxyRefs } from 'vue'
import { KeyRound, Pencil, Search, Trash2 } from '@lucide/vue'
import Button from 'primevue/button'
import Checkbox from 'primevue/checkbox'
import Column from 'primevue/column'
import DataTable from 'primevue/datatable'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Password from 'primevue/password'
import Select from 'primevue/select'
import Tag from 'primevue/tag'

import { getDepartmentBadgeStyle } from '@/constants/departments'
import { adminPermissionsKey } from './composables/adminPermissions.context'

const permissionsState = inject(adminPermissionsKey)
if (!permissionsState) throw new Error('Brak stanu uprawnień.')
const permissions = proxyRefs(permissionsState)

function departmentBadgeStyle(name: string): Record<string, string> {
  return getDepartmentBadgeStyle(permissions.options.departments.find((department) => department.name === name)?.slug)
}
</script>

<template>
  <section class="permissions-workspace">
    <div class="permissions-list">
      <div class="permissions-list__heading"><div><p>Kontrola dostępu</p><h2>Użytkownicy</h2></div><label><Search :size="16" /><InputText v-model="permissions.userSearch" placeholder="Szukaj użytkownika" /></label></div>
      <DataTable v-model:selection="permissions.selectedUser" :value="permissions.filteredUsers" :loading="permissions.isLoading" data-key="id" selection-mode="single" responsive-layout="scroll">
        <Column field="username" header="Użytkownik" />
        <Column header="Rola"><template #body="{ data }"><Tag :value="data.role?.name ?? 'Brak roli'" :severity="data.role ? 'secondary' : 'danger'" /></template></Column>
        <Column header="Działy"><template #body="{ data }"><Tag :value="`${data.departmentAccesses.length} działów`" severity="info" /></template></Column>
        <template #empty><div class="permissions-empty">Nie znaleziono użytkowników.</div></template>
      </DataTable>
    </div>
    <aside class="permissions-details">
      <template v-if="permissions.selectedUser">
        <div><p>Wybrany użytkownik</p><h2>{{ permissions.selectedUser.username }}</h2><Tag :value="permissions.selectedUser.role?.name ?? 'Brak roli'" :severity="permissions.selectedUser.role ? 'secondary' : 'danger'" /></div>
        <section><h3>Działy <Tag :value="`${permissions.selectedUser.departmentAccesses.length} / ${permissions.options.departments.length}`" severity="info" /></h3><div class="permissions-tags"><Tag v-for="access in permissions.selectedUser.departmentAccesses" :key="access.id" :value="access.name" :style="departmentBadgeStyle(access.name)" /><span v-if="!permissions.selectedUser.departmentAccesses.length">Brak przypisanych działów</span></div></section>
        <footer><Button label="Edytuj" severity="secondary" outlined @click="permissions.openEditUserDialog(permissions.selectedUser)"><template #icon><Pencil :size="15" /></template></Button><Button label="Hasło" severity="secondary" outlined @click="permissions.openPasswordDialog(permissions.selectedUser)"><template #icon><KeyRound :size="15" /></template></Button><Button severity="danger" outlined aria-label="Usuń użytkownika" @click="permissions.confirmDeleteUser(permissions.selectedUser)"><template #icon><Trash2 :size="15" /></template></Button></footer>
      </template>
      <div v-else class="permissions-empty">Wybierz użytkownika z tabeli.</div>
    </aside>
  </section>

  <Dialog v-model:visible="permissions.userDialogVisible" modal :header="permissions.editedUser ? `Użytkownik: ${permissions.editedUser.username}` : 'Nowy użytkownik'" :style="{ width: 'min(760px, 96vw)' }">
    <form class="permission-form" @submit.prevent="permissions.saveUser">
      <div class="form-grid"><label><span>Nazwa użytkownika</span><InputText v-model="permissions.userForm.username" fluid /></label><label v-if="!permissions.editedUser"><span>Hasło</span><Password v-model="permissions.userForm.password" :feedback="false" toggle-mask fluid /></label><label><span>Rola</span><Select v-model="permissions.userForm.roleId" :options="permissions.options.roles" option-label="name" option-value="id" placeholder="Wybierz rolę" fluid /></label></div>
      <section class="form-section"><h3>Działy</h3><div v-for="department in permissions.options.departments" :key="department.id" class="access-row"><Checkbox :model-value="permissions.userForm.departmentIds.has(department.id)" binary @update:model-value="permissions.toggleDepartment(department.id, $event)" /><strong>{{ department.name }}</strong></div></section>
      <footer><Button type="button" label="Anuluj" severity="secondary" text @click="permissions.userDialogVisible = false" /><Button type="submit" :label="permissions.editedUser ? 'Zapisz użytkownika' : 'Utwórz użytkownika'" :loading="permissions.isSaving" /></footer>
    </form>
  </Dialog>

  <Dialog v-model:visible="permissions.passwordDialogVisible" modal header="Zmień hasło" :style="{ width: 'min(420px, 96vw)' }"><form class="permission-form" @submit.prevent="permissions.savePassword"><label><span>Nowe hasło</span><Password v-model="permissions.password" :feedback="false" toggle-mask fluid /></label><footer><Button type="button" label="Anuluj" severity="secondary" text @click="permissions.passwordDialogVisible = false" /><Button type="submit" label="Zapisz hasło" :loading="permissions.isSaving" /></footer></form></Dialog>
</template>
