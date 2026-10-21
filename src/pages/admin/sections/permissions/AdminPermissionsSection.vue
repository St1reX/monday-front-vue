<script setup lang="ts">
import { provide, proxyRefs } from 'vue'
import { Plus } from '@lucide/vue'
import Button from 'primevue/button'

import AdminSectionHeader from '@/pages/admin/sections/shared/AdminSectionHeader.vue'
import PermissionRolesTab from './PermissionRolesTab.vue'
import PermissionUsersTab from './PermissionUsersTab.vue'
import { adminPermissionsKey } from './composables/adminPermissions.context'
import { useAdminPermissions } from './composables/useAdminPermissions'

const permissionsState = useAdminPermissions()
provide(adminPermissionsKey, permissionsState)
const permissions = proxyRefs(permissionsState)
</script>

<template>
  <main class="permissions-admin">
    <AdminSectionHeader eyebrow="System" title="Uprawnienia" description="Role definiują możliwości w systemie, a działy wyznaczają zakres pracy użytkownika.">
      <template #actions>
        <Button v-if="permissions.activeTab === 'users'" label="Dodaj użytkownika" @click="permissions.openCreateUserDialog"><template #icon><Plus :size="17" /></template></Button>
        <Button v-else label="Dodaj rolę" @click="permissions.openCreateRoleDialog"><template #icon><Plus :size="17" /></template></Button>
      </template>
      <template #metrics>
        <section class="permissions-metrics">
          <article><span>{{ permissions.animatedUsersCount }}</span><div><small>Użytkownicy</small></div></article>
          <article><span>{{ permissions.animatedRolesCount }}</span><div><small>Role</small></div></article>
          <article><span>{{ permissions.animatedFullDepartmentsCount }}</span><div><small>Komplet działów</small></div></article>
        </section>
      </template>
    </AdminSectionHeader>

    <div class="permissions-tabs" role="tablist" aria-label="Uprawnienia">
      <Button :severity="permissions.activeTab === 'users' ? 'primary' : 'secondary'" :outlined="permissions.activeTab !== 'users'" label="Użytkownicy" @click="permissions.activeTab = 'users'" />
      <Button :severity="permissions.activeTab === 'roles' ? 'primary' : 'secondary'" :outlined="permissions.activeTab !== 'roles'" label="Role" @click="permissions.activeTab = 'roles'" />
    </div>

    <PermissionUsersTab v-if="permissions.activeTab === 'users'" />
    <PermissionRolesTab v-else />
  </main>
</template>

<style>
.permissions-admin { display: grid; gap: 20px; padding: 28px; background: #f6f8fb; }.permissions-metrics { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; }.permissions-metrics article { display: flex; align-items: center; gap: 10px; min-height: 82px; padding: 15px; border: 1px solid #e4e9f2; border-radius: 10px; background: #fff; }.permissions-metrics span { display: grid; width: 38px; height: 38px; place-items: center; border-radius: 9px; background: #eef2ff; color: var(--app-primary); font-weight: 800; }.permissions-metrics small { color: #68778f; font-size: .76rem; font-weight: 750; }.permissions-tabs { display: flex; gap: 8px; }.permissions-workspace { display: grid; grid-template-columns: minmax(0, 1fr) minmax(310px, .38fr); overflow: hidden; border: 1px solid #e4e9f2; border-radius: 10px; background: #fff; }.permissions-list { min-width: 0; border-right: 1px solid #e8ecf3; }.permissions-list__heading { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 16px; border-bottom: 1px solid #e8ecf3; }.permissions-list__heading p, .permissions-details p { margin: 0 0 4px; color: var(--app-primary); font-size: .75rem; font-weight: 750; letter-spacing: .04em; text-transform: uppercase; }.permissions-list__heading h2, .permissions-details h2 { margin: 0; color: #29374d; font-size: 1.05rem; }.permissions-list__heading label { display: flex; align-items: center; gap: 8px; width: min(300px, 100%); padding: 0 10px; border: 1px solid #dde4ee; border-radius: 7px; color: #8491a5; }.permissions-list__heading .p-inputtext { width: 100%; border: 0; box-shadow: none; }.permissions-details { display: grid; align-content: start; gap: 20px; padding: 20px; }.permissions-details section { display: grid; gap: 9px; }.permissions-details h3 { display: flex; align-items: center; justify-content: space-between; margin: 0; color: #43516a; font-size: .82rem; }.permissions-details footer, .permission-form footer { display: flex; justify-content: flex-end; gap: 8px; }.permissions-tags { display: flex; flex-wrap: wrap; gap: 6px; }.permissions-tags > span, .role-description { color: #77859a; font-size: .84rem; }.role-description { margin-top: 12px !important; text-transform: none !important; letter-spacing: normal !important; }.permissions-empty { min-height: 220px; display: grid; place-items: center; color: #8290a4; }.permission-form { display: grid; gap: 20px; }.permission-form label { display: grid; gap: 7px; }.permission-form label > span { color: #475569; font-size: .82rem; font-weight: 700; }.form-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; }.form-section { display: grid; gap: 8px; }.form-section h3 { margin: 0; color: #334155; font-size: .92rem; }.access-row { display: grid; grid-template-columns: auto minmax(0, 1fr) minmax(150px, auto); align-items: center; gap: 10px; min-height: 42px; padding: 8px 10px; border-bottom: 1px solid #edf0f5; }.access-row:last-child { border-bottom: 0; } @media (max-width: 900px) { .permissions-workspace { grid-template-columns: 1fr; }.permissions-list { border-right: 0; border-bottom: 1px solid #e8ecf3; }.permissions-metrics { grid-template-columns: 1fr; }.form-grid { grid-template-columns: 1fr; } }
</style>
