<script setup lang="ts">
import { proxyRefs, ref } from 'vue'
import {
  KeyRound,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  UserRound,
  UsersRound,
} from '@lucide/vue'
import Avatar from 'primevue/avatar'
import Button from 'primevue/button'
import Checkbox from 'primevue/checkbox'
import Column from 'primevue/column'
import ContextMenu from 'primevue/contextmenu'
import DataTable from 'primevue/datatable'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Password from 'primevue/password'
import Select from 'primevue/select'
import Tag from 'primevue/tag'
import { getDepartmentBadgeStyle } from '@/constants/departments'
import AdminSectionHeader from '@/pages/admin/components/shared/AdminSectionHeader.vue'
import { resolveBackendAssetUrl } from '@/utils/resolveBackendAssetUrl'
import { getInitial } from '@/utils/stringUtils'
import { useAdminPermissions } from './composables/useAdminPermissions'

const permissions = proxyRefs(useAdminPermissions())
const contextMenu = ref<InstanceType<typeof ContextMenu> | null>(null)
const contextMenuItems = [
  {
    label: 'Edytuj uprawnienia',
    command: () => permissions.selectedUser && permissions.openEditDialog(permissions.selectedUser),
  },
  {
    label: 'Zmień hasło',
    command: () =>
      permissions.selectedUser && permissions.openPasswordDialog(permissions.selectedUser),
  },
  {
    label: 'Usuń użytkownika',
    command: () => permissions.selectedUser && permissions.confirmDelete(permissions.selectedUser),
  },
]
function avatarUrl(avatar: string | null): string | undefined {
  return resolveBackendAssetUrl(avatar)
}

function getDepartmentAccessBadgeStyle(accessName: string): Record<string, string> {
  const department = permissions.options.departments.find(
    (option) => option.name === accessName,
  )

  return getDepartmentBadgeStyle(department?.slug)
}

function openContextMenu(event: Event, user: NonNullable<typeof permissions.selectedUser>): void {
  permissions.selectUser(user)
  contextMenu.value?.show(event)
}
</script>

<template>
  <main class="permissions-admin">
    <AdminSectionHeader eyebrow="System" title="Uprawnienia" description="Przypisuj dostęp do działów i modułów dla każdego konta.">
      <template #actions><Button label="Dodaj użytkownika" @click="permissions.openCreateDialog"
        ><template #icon><Plus :size="17" /></template
      ></Button></template>
      <template #metrics><section class="permissions-metrics">
      <article>
        <span><UsersRound :size="20" /></span>
        <div>
          <small>Użytkownicy</small><strong>{{ permissions.animatedUsersCount }}</strong>
        </div>
      </article>
      <article>
        <span><UserRound :size="20" /></span>
        <div>
          <small>Komplet działów</small
          ><strong>{{ permissions.animatedFullDepartmentsCount }}</strong>
        </div>
      </article>
      <article class="is-accent">
        <span><ShieldCheck :size="20" /></span>
        <div>
          <small>Nadane moduły</small><strong>{{ permissions.animatedModuleAccessesCount }}</strong>
        </div>
      </article>
    </section></template>
    </AdminSectionHeader>
    <section class="permissions-workspace">
      <div class="permissions-list">
        <div class="permissions-list__heading">
          <div>
            <p>Kontrola dostępu</p>
            <h2>Użytkownicy</h2>
          </div>
          <label
            ><Search :size="16" /><InputText
              v-model="permissions.search"
              placeholder="Szukaj użytkownika"
          /></label>
        </div>
        <DataTable
          v-model:selection="permissions.selectedUser"
          :value="permissions.filteredUsers"
          :loading="permissions.isLoading"
          data-key="id"
          selection-mode="single"
          class="permissions-table"
          responsive-layout="scroll"
          @row-contextmenu="openContextMenu($event.originalEvent, $event.data)"
          ><Column header="Użytkownik"
            ><template #body="{ data }"
              ><div class="user-cell">
                <Avatar
                  :image="avatarUrl(data.avatar)"
                  :label="
                    avatarUrl(data.avatar) ? undefined : getInitial(data.username)
                  "
                  shape="circle"
                />
                <div>
                  <strong>{{ data.username }}</strong
                  ><small
                    >Utworzono
                    {{ new Intl.DateTimeFormat('pl-PL').format(new Date(data.createdAt)) }}</small
                  >
                </div>
              </div></template
            ></Column
          ><Column header="Działy"
            ><template #body="{ data }"
              ><Tag
                :value="`${data.departmentAccesses.length} działów`"
                severity="info" /></template></Column
          ><Column header="Moduły"
            ><template #body="{ data }"
              ><Tag
                :value="`${data.moduleAccesses.length} modułów`"
                severity="secondary" /></template></Column
          ><template #empty
            ><div class="permissions-empty">Nie znaleziono użytkowników.</div></template
          ></DataTable
        >
      </div>
      <aside class="permissions-details">
        <template v-if="permissions.selectedUser"
          ><Avatar
            class="permissions-details__avatar"
            :image="avatarUrl(permissions.selectedUser.avatar)"
            :label="
              avatarUrl(permissions.selectedUser.avatar)
                ? undefined
                : getInitial(permissions.selectedUser.username)
            "
            shape="circle" />
          <div class="permissions-details__title">
            <p>Wybrany użytkownik</p>
            <h2>{{ permissions.selectedUser.username }}</h2>
            <span
              >Utworzono
              {{
                new Intl.DateTimeFormat('pl-PL').format(
                  new Date(permissions.selectedUser.createdAt),
                )
              }}</span
            >
          </div>
          <section>
            <h3>
              Działy
              <Tag
                :value="`${permissions.selectedUser.departmentAccesses.length} / ${permissions.options.departments.length}`"
                severity="info"
              />
            </h3>
            <div class="permissions-tags">
              <Tag
                v-for="access in permissions.selectedUser.departmentAccesses"
                :key="access.id"
                :value="access.name"
                :style="getDepartmentAccessBadgeStyle(access.name)"
              /><span v-if="!permissions.selectedUser.departmentAccesses.length"
                >Brak przypisanych działów</span
              >
            </div>
          </section>
          <section>
            <h3>
              Moduły
              <Tag
                :value="`${permissions.selectedUser.moduleAccesses.length} / ${permissions.options.modules.length}`"
                severity="secondary"
              />
            </h3>
            <div class="permissions-tags">
              <Tag
                v-for="access in permissions.selectedUser.moduleAccesses"
                :key="access.id"
                :value="access.name"
                severity="secondary"
              /><span v-if="!permissions.selectedUser.moduleAccesses.length"
                >Brak przypisanych modułów</span
              >
            </div>
          </section>
          <footer>
            <Button
              label="Edytuj"
              severity="secondary"
              outlined
              @click="permissions.openEditDialog(permissions.selectedUser)"
              ><template #icon><Pencil :size="15" /></template></Button
            ><Button
              label="Hasło"
              severity="secondary"
              outlined
              @click="permissions.openPasswordDialog(permissions.selectedUser)"
              ><template #icon><KeyRound :size="15" /></template></Button
            ><Button
              severity="danger"
              outlined
              aria-label="Usuń użytkownika"
              @click="permissions.confirmDelete(permissions.selectedUser)"
              ><template #icon><Trash2 :size="15" /></template
            ></Button></footer
        ></template>
        <div v-else class="permissions-empty">Wybierz użytkownika z tabeli.</div>
      </aside>
      <ContextMenu ref="contextMenu" :model="contextMenuItems" class="permissions-context-menu">
        <template #item="{ item, props }">
          <a
            v-bind="props.action"
            class="permissions-context-menu__item"
            :class="{ 'is-danger': item.label === 'Usuń użytkownika' }"
          >
            <Pencil v-if="item.label === 'Edytuj uprawnienia'" :size="15" />
            <KeyRound v-else-if="item.label === 'Zmień hasło'" :size="15" />
            <Trash2 v-else :size="15" />
            <span>{{ item.label }}</span>
          </a>
        </template>
      </ContextMenu>
    </section>
    <Dialog
      v-model:visible="permissions.dialogVisible"
      modal
      :header="
        permissions.editedUser
          ? `Uprawnienia: ${permissions.editedUser.username}`
          : 'Nowy użytkownik'
      "
      :style="{ width: 'min(900px, 96vw)' }"
      ><form class="permission-form" @submit.prevent="permissions.saveUser">
        <div class="form-grid">
          <label
            ><span>Nazwa użytkownika</span
            ><InputText v-model="permissions.form.username" fluid /></label
          ><label v-if="!permissions.editedUser"
            ><span>Hasło</span
            ><Password v-model="permissions.form.password" :feedback="false" toggle-mask fluid
          /></label>
        </div>
        <div class="form-access">
          <section>
            <h3>Działy</h3>
            <div
              v-for="department in permissions.options.departments"
              :key="department.id"
              class="access-row"
            >
              <Checkbox
                :model-value="Boolean(permissions.form.departmentLevels[department.id])"
                binary
                @update:model-value="
                  permissions.toggleAccess(permissions.form.departmentLevels, department.id, $event)
                "
              /><strong>{{ department.name }}</strong
              ><Select
                v-if="permissions.form.departmentLevels[department.id]"
                v-model="permissions.form.departmentLevels[department.id]"
                :options="permissions.levelOptions"
                option-label="label"
                option-value="value"
              />
            </div>
          </section>
          <section>
            <h3>Moduły</h3>
            <div v-for="module in permissions.options.modules" :key="module.id" class="access-row">
              <Checkbox
                :model-value="Boolean(permissions.form.moduleLevels[module.id])"
                binary
                @update:model-value="
                  permissions.toggleAccess(permissions.form.moduleLevels, module.id, $event)
                "
              /><strong>{{ module.name }}</strong
              ><Select
                v-if="permissions.form.moduleLevels[module.id]"
                v-model="permissions.form.moduleLevels[module.id]"
                :options="permissions.levelOptions"
                option-label="label"
                option-value="value"
              />
            </div>
          </section>
        </div>
        <footer>
          <Button
            type="button"
            label="Anuluj"
            severity="secondary"
            text
            @click="permissions.dialogVisible = false"
          /><Button
            type="submit"
            :label="permissions.editedUser ? 'Zapisz zmiany' : 'Utwórz użytkownika'"
            :loading="permissions.isSaving"
          />
        </footer></form
    ></Dialog>
    <Dialog
      v-model:visible="permissions.passwordDialogVisible"
      modal
      header="Zmień hasło"
      :style="{ width: 'min(420px, 96vw)' }"
      ><form class="permission-form" @submit.prevent="permissions.savePassword">
        <label
          ><span>Nowe hasło</span
          ><Password v-model="permissions.password" :feedback="false" toggle-mask fluid
        /></label>
        <footer>
          <Button
            type="button"
            label="Anuluj"
            severity="secondary"
            text
            @click="permissions.passwordDialogVisible = false"
          /><Button type="submit" label="Zapisz hasło" :loading="permissions.isSaving" />
        </footer></form
    ></Dialog>
  </main>
</template>

<style scoped>
.permissions-admin {
  min-height: 100vh;
  display: grid;
  align-content: start;
  gap: 20px;
  padding: 28px;
  background: #f6f8fb;
}
.permissions-admin__header,
.permissions-metrics article,
.permissions-list__heading,
.user-cell,
.permissions-details footer {
  display: flex;
  align-items: center;
  gap: 10px;
}
.permissions-admin__header,
.permissions-list__heading {
  justify-content: space-between;
}
.permissions-admin__header {
  align-items: flex-end;
}
.permissions-admin p,
.permissions-list__heading p,
.permissions-details__title p {
  margin: 0 0 4px;
  color: var(--app-primary);
  font-size: 0.75rem;
  font-weight: 750;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}
.permissions-admin h1 {
  margin: 0;
  color: #13213a;
  font-size: 1.7rem;
  letter-spacing: -0.035em;
}
.permissions-admin__header span,
.permissions-details__title span {
  display: block;
  margin-top: 7px;
  color: #68778f;
  font-size: 0.9rem;
}
.permissions-metrics {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 14px;
}
.permissions-metrics article {
  min-height: 94px;
  padding: 15px;
  border: 1px solid #e4e9f2;
  border-radius: 10px;
  background: #fff;
}
.permissions-metrics article > span {
  width: 39px;
  height: 39px;
  display: grid;
  place-items: center;
  border-radius: 9px;
  background: #eef2ff;
  color: var(--app-primary);
}
.permissions-metrics small,
.permissions-metrics strong {
  display: block;
}
.permissions-metrics small {
  color: #68778f;
  font-size: 0.76rem;
  font-weight: 750;
}
.permissions-metrics strong {
  margin-top: 3px;
  color: #1c2941;
  font-size: 1.45rem;
}
.permissions-metrics .is-accent {
  border: 0;
  background: linear-gradient(135deg, #172b85, #4356bd);
}
.permissions-metrics .is-accent > span {
  background: rgba(255, 255, 255, 0.16);
  color: #fff;
}
.permissions-metrics .is-accent small {
  color: rgba(255, 255, 255, 0.72);
}
.permissions-metrics .is-accent strong {
  color: #fff;
}
.permissions-workspace {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(310px, 0.38fr);
  overflow: hidden;
  border: 1px solid #e4e9f2;
  border-radius: 10px;
  background: #fff;
}
.permissions-list {
  min-width: 0;
  border-right: 1px solid #e8ecf3;
}
.permissions-list__heading {
  padding: 16px;
  border-bottom: 1px solid #e8ecf3;
}
.permissions-list__heading h2,
.permissions-details h2 {
  margin: 0;
  color: #29374d;
  font-size: 1.05rem;
}
.permissions-list__heading label {
  display: flex;
  align-items: center;
  gap: 8px;
  width: min(300px, 100%);
  padding: 0 10px;
  border: 1px solid #dde4ee;
  border-radius: 7px;
  color: #8491a5;
}
.permissions-list__heading :deep(.p-inputtext) {
  width: 100%;
  border: 0;
  box-shadow: none;
}
.permissions-table {
  font-size: 0.84rem;
}
.user-cell :deep(.p-avatar),
.permissions-details__avatar {
  width: 38px;
  height: 38px;
  background: #dce4f7;
  color: #354663;
  font-size: 0.8rem;
  font-weight: 800;
}
.user-cell div {
  display: grid;
  gap: 3px;
}
.user-cell strong {
  color: #29374d;
}
.user-cell small,
.permissions-tags > span {
  color: #77859a;
  font-size: 0.74rem;
}
.permissions-details {
  display: grid;
  align-content: start;
  gap: 20px;
  padding: 20px;
}
.permissions-details__avatar {
  width: 72px;
  height: 72px;
  font-size: 1.6rem;
}
.permissions-details__title h2 {
  font-size: 1.25rem;
}
.permissions-details section {
  display: grid;
  gap: 9px;
}
.permissions-details h3 {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 0;
  color: #43516a;
  font-size: 0.82rem;
}
.permissions-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.permissions-details footer {
  justify-content: flex-start;
}
.permissions-empty {
  min-height: 220px;
  display: grid;
  place-items: center;
  color: #8290a4;
}
.permission-form {
  display: grid;
  gap: 22px;
}
.permission-form label {
  display: grid;
  gap: 7px;
}
.permission-form label > span {
  font-size: 0.82rem;
  font-weight: 700;
  color: #475569;
}
.form-grid,
.form-access {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 22px;
}
.form-access section {
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  overflow: hidden;
}
.form-access h3 {
  margin: 0;
  padding: 12px 14px;
  border-bottom: 1px solid #e2e8f0;
  font-size: 0.9rem;
}
.access-row {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) 130px;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  border-bottom: 1px solid #f1f5f9;
}
.access-row:last-child {
  border-bottom: 0;
}
.access-row :deep(.p-select) {
  width: 130px;
}
.permission-form footer {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}
@media (max-width: 900px) {
  .permissions-workspace {
    grid-template-columns: 1fr;
  }
  .permissions-list {
    border-right: 0;
    border-bottom: 1px solid #e8ecf3;
  }
}
@media (max-width: 760px) {
  .permissions-admin {
    padding: 18px;
  }
  .permissions-admin__header,
  .permissions-list__heading {
    align-items: stretch;
    flex-direction: column;
  }
  .permissions-metrics,
  .form-grid,
  .form-access {
    grid-template-columns: 1fr;
  }
  .permissions-list__heading label {
    width: 100%;
  }
  .access-row {
    grid-template-columns: auto 1fr;
  }
  .access-row :deep(.p-select) {
    grid-column: 2;
    width: 100%;
  }
}
.permissions-workspace {
  align-items: start;
}
.permissions-details {
  align-self: start;
}
.user-cell :deep(.p-avatar),
.permissions-details__avatar {
  flex: 0 0 38px;
  overflow: hidden;
}
.user-cell :deep(.p-avatar img),
.permissions-details__avatar :deep(img) {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.permissions-details__avatar {
  flex-basis: 72px;
}
.permissions-context-menu__item {
  display: flex;
  align-items: center;
  gap: 8px;
}
.permissions-context-menu__item.is-danger {
  color: var(--app-danger);
}
.permissions-metrics article { animation: permissions-metric-enter .42s ease-out both; }
.permissions-metrics article:nth-child(2) { animation-delay: .06s; }
.permissions-metrics article:nth-child(3) { animation-delay: .12s; }
@keyframes permissions-metric-enter { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: translateY(0); } }
</style>
