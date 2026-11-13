<script setup lang="ts">
import { computed, provide, proxyRefs } from 'vue'
import { Building2, Plus, RefreshCw, ShieldCheck, UsersRound, UserRoundMinus } from '@lucide/vue'
import Button from 'primevue/button'
import Message from 'primevue/message'

import AppStatistics from '@/components/layout/AppStatistics.vue'
import AdminMetricCard from '@/pages/admin/sections/shared/AdminMetricCard.vue'
import { useAnimatedNumber } from '@/composables/ui/useAnimatedNumber'
import AdminSectionHeader from '@/pages/admin/sections/shared/AdminSectionHeader.vue'
import PermissionRolesTab from './PermissionRolesTab.vue'
import PermissionUsersTab from './PermissionUsersTab.vue'
import { adminPermissionsKey, useAdminPermissions } from './composables/useAdminPermissions'

const props = withDefaults(
  defineProps<{
    activeTab: 'users' | 'roles'
    roleSlug?: string
    title?: string
    eyebrow?: string
    description?: string
    createUserLabel?: string
  }>(),
  {
    title: 'Uprawnienia',
    eyebrow: 'System',
    description:
      'Role definiują możliwości w systemie, a działy wyznaczają zakres pracy użytkownika.',
    createUserLabel: 'Dodaj użytkownika',
  },
)
const permissionsState = useAdminPermissions(props.roleSlug)
provide(adminPermissionsKey, permissionsState)
const permissions = proxyRefs(permissionsState)
const usersWithDepartmentsCount = computed(
  () => permissions.users.filter((user) => user.departmentAccesses.length > 0).length,
)
const animatedWithDepartmentsCount = useAnimatedNumber(usersWithDepartmentsCount)
const animatedWithoutDepartmentsCount = useAnimatedNumber(
  computed(() => permissions.users.length - usersWithDepartmentsCount.value),
)

const statisticItems = computed(() => [
  { icon: UsersRound, label: 'Użytkownicy', value: permissions.animatedUsersCount },
  { icon: ShieldCheck, label: 'Role', value: permissions.animatedRolesCount },
  {
    icon: Building2,
    label: 'Komplet działów',
    value: permissions.animatedFullDepartmentsCount,
  },
])
</script>

<template>
  <main class="permissions-admin">
    <AdminSectionHeader :eyebrow="eyebrow" :title="title" :description="description">
      <template #actions>
        <Button
          v-if="roleSlug"
          label="Odśwież"
          severity="secondary"
          outlined
          :loading="permissions.isLoading"
          @click="permissions.loadData"
        >
          <template #icon><RefreshCw :size="16" /></template>
        </Button>
        <Button
          v-if="props.activeTab === 'users'"
          :label="createUserLabel"
          :disabled="Boolean(roleSlug) && permissions.options.roles.length === 0"
          @click="permissions.openCreateUserDialog"
          ><template #icon><Plus :size="17" /></template
        ></Button>
        <Button v-else label="Dodaj rolę" @click="permissions.openCreateRoleDialog"
          ><template #icon><Plus :size="17" /></template
        ></Button>
      </template>
      <template #metrics>
        <section v-if="roleSlug" class="admin-metrics" :aria-label="`Podsumowanie: ${title}`">
          <AdminMetricCard :index="0">
            <UsersRound :size="19" /><span>{{ title }}</span
            ><strong>{{ permissions.animatedUsersCount }}</strong>
          </AdminMetricCard>
          <AdminMetricCard :index="1">
            <Building2 :size="19" /><span>Z przypisanym działem</span
            ><strong>{{ animatedWithDepartmentsCount }}</strong>
          </AdminMetricCard>
          <AdminMetricCard class="admin-metrics__accent" :index="2">
            <UserRoundMinus :size="19" /><span>Bez przypisanego działu</span
            ><strong>{{ animatedWithoutDepartmentsCount }}</strong>
          </AdminMetricCard>
        </section>
        <AppStatistics v-else :items="statisticItems" />
      </template>
    </AdminSectionHeader>

    <Message
      v-if="roleSlug && !permissions.isLoading && permissions.options.roles.length === 0"
      severity="warn"
      :closable="false"
      >Brak skonfigurowanej roli dla tej listy kont.</Message
    >
    <PermissionUsersTab v-if="props.activeTab === 'users'" />
    <PermissionRolesTab v-else />
  </main>
</template>

<style src="../shared/adminMetrics.css"></style>

<style>
.permissions-admin {
  display: grid;
  gap: 20px;
  padding: 28px;
  background: var(--app-bg);
}
.permissions-workspace {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(310px, 0.38fr);
  overflow: hidden;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
  background: var(--app-surface);
}
.permissions-list {
  min-width: 0;
  border-right: 1px solid var(--app-border);
}
.permissions-list__heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 16px;
  border-bottom: 1px solid var(--app-border);
}
.permissions-list__heading p,
.permissions-details__header > p {
  margin: 0 0 4px;
  color: var(--app-primary);
  font-size: 0.75rem;
  font-weight: 750;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}
.permissions-list__heading h2,
.permissions-details h2 {
  margin: 0;
  color: var(--app-text-heading);
  font-size: 1.05rem;
}
.permissions-list__filters {
  display: flex;
  align-items: center;
  gap: 8px;
  width: min(580px, 100%);
}
.permissions-list__filters > label {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex: 1;
  padding: 0 10px;
  border: 1px solid #dde4ee;
  border-radius: var(--app-radius-sm);
  color: var(--app-text-muted);
}
.permissions-list__filters .p-inputtext {
  width: 100%;
  border: 0;
  box-shadow: none;
}
.permissions-list__filters .p-select {
  width: min(230px, 42vw);
}
.permissions-department-filter__header {
  padding: 8px 12px;
}
.permissions-department-filter__option {
  display: flex;
  align-items: center;
  gap: 8px;
}
.permissions-details {
  display: grid;
  align-content: start;
  gap: 14px;
  padding: 14px;
  background: var(--app-bg);
}
.permissions-details__header,
.permissions-details__section {
  display: grid;
  gap: 10px;
  padding: 14px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
  background: var(--app-surface);
}
.permissions-details__header .p-tag {
  justify-self: start;
}
.permissions-details__slug {
  color: var(--app-text-muted);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 0.76rem;
}
.permissions-details h3 {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin: 0;
  color: var(--app-text-muted);
  font-size: 0.82rem;
}
.permissions-details__actions,
.permission-form footer {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
}
.permissions-details__actions {
  padding: 2px 2px 0;
}
.permissions-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.permissions-details .permission-module-tag.p-tag {
  border: 1px solid var(--app-border);
  background: var(--app-bg);
  color: var(--app-text-soft);
  font-size: 0.75rem;
  font-weight: 650;
}
.permissions-details .permission-module-tag--more.p-tag {
  border-color: var(--app-border-strong);
  background: var(--app-surface-muted);
  color: var(--app-text-soft);
}
.permissions-tags > span,
.permissions-details__header .role-description {
  color: var(--app-text-muted);
  font-size: 0.84rem;
}
.role-description {
  margin: 2px 0 0 !important;
  line-height: 1.45;
  text-transform: none !important;
  letter-spacing: normal !important;
}
.permissions-context-menu__item {
  display: flex;
  align-items: center;
  gap: 9px;
  width: 100%;
  padding: 9px 11px;
  color: var(--app-text-soft);
  font-size: 0.82rem;
  text-decoration: none;
}
.permissions-context-menu__item.is-danger {
  color: #c2413a;
}
.permissions-empty {
  min-height: 220px;
  display: grid;
  place-items: center;
  color: var(--app-text-muted);
}
.permission-form {
  display: grid;
  gap: 20px;
}
.permission-form label {
  display: grid;
  gap: 7px;
}
.permission-form label > span {
  color: var(--app-text-soft);
  font-size: 0.82rem;
  font-weight: 700;
}
.form-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;
}
.form-section {
  display: grid;
  gap: 8px;
}
.form-section h3 {
  margin: 0;
  color: #334155;
  font-size: 0.92rem;
}
.access-row {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) minmax(150px, auto);
  align-items: center;
  gap: 10px;
  min-height: 42px;
  padding: 8px 10px;
  border-bottom: 1px solid var(--app-border);
}
.access-row:last-child {
  border-bottom: 0;
}
@media (max-width: 900px) {
  .permissions-workspace {
    grid-template-columns: 1fr;
  }
  .permissions-list {
    border-right: 0;
    border-bottom: 1px solid var(--app-border);
  }
  .permissions-list__heading {
    align-items: flex-start;
    flex-direction: column;
  }
  .permissions-list__filters {
    width: 100%;
  }
  .form-grid {
    grid-template-columns: 1fr;
  }
}
</style>
