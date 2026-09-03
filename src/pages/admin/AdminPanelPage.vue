<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import {
  BarChart3,
  Bell,
  Bot,
  Boxes,
  Building2,
  Factory,
  LogOut,
  MessageSquareText,
  Package,
  Printer,
  ShieldCheck,
  Ticket,
  Zap,
  type LucideIcon,
} from '@lucide/vue'
import Avatar from 'primevue/avatar'
import Sidebar from 'primevue/sidebar'
import SidebarAside from 'primevue/sidebaraside'
import SidebarContent from 'primevue/sidebarcontent'
import SidebarFooter from 'primevue/sidebarfooter'
import SidebarGroup from 'primevue/sidebargroup'
import SidebarGroupContent from 'primevue/sidebargroupcontent'
import SidebarGroupLabel from 'primevue/sidebargrouplabel'
import SidebarHeader from 'primevue/sidebarheader'
import SidebarLayout from 'primevue/sidebarlayout'
import SidebarMenu from 'primevue/sidebarmenu'
import SidebarMenuButton from 'primevue/sidebarmenubutton'
import SidebarMenuItem from 'primevue/sidebarmenuitem'
import SidebarPanel from 'primevue/sidebarpanel'
import SidebarSpacer from 'primevue/sidebarspacer'

import { useAuthStore } from '@/stores/auth.store'
import { resolveBackendAssetUrl } from '@/utils/resolveBackendAssetUrl'

type AdminNavigationItem = {
  label: string
  icon: LucideIcon
}

type AdminNavigationGroup = {
  label: string
  items: AdminNavigationItem[]
}

const router = useRouter()
const authStore = useAuthStore()
const sidebarOpen = ref(false)

const navigationGroups: AdminNavigationGroup[] = [
  {
    label: 'Katalog',
    items: [
      { label: 'Produkty', icon: Package },
      { label: 'Kontrahenci', icon: Building2 },
    ],
  },
  {
    label: 'Operacje',
    items: [
      { label: 'Produkcja', icon: Factory },
      { label: 'Kolejka druku', icon: Printer },
      { label: 'Laser', icon: Zap },
    ],
  },
  {
    label: 'Komunikacja',
    items: [
      { label: 'Zgłoszenia', icon: Ticket },
      { label: 'Czat działów', icon: MessageSquareText },
      { label: 'Ogłoszenia', icon: Bell },
    ],
  },
  {
    label: 'System',
    items: [
      { label: 'Statystyki', icon: BarChart3 },
      { label: 'Uprawnienia', icon: ShieldCheck },
      { label: 'Monday API', icon: Bot },
    ],
  },
]

const userAvatarUrl = computed(() => resolveBackendAssetUrl(authStore.user?.avatar))
const userInitial = computed(() => authStore.user?.username.charAt(0).toUpperCase() ?? '?')
const username = computed(() => authStore.user?.username ?? 'Administrator')

async function logout(): Promise<void> {
  await authStore.logout()
  await router.push('/login')
}
</script>

<template>
  <SidebarLayout class="admin-shell">
    <Sidebar
      id="admin-sidebar"
      v-model:open="sidebarOpen"
      variant="sidebar"
      collapsible="icon"
      side="left"
      :open-on-hover="true"
      width="312px"
      icon-width="76px"
      class="admin-sidebar"
    >
      <SidebarSpacer />
      <SidebarAside>
        <SidebarPanel class="admin-sidebar__panel">
          <SidebarHeader>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton class="admin-sidebar__brand" as="div">
                  <RouterLink class="admin-sidebar__brand-link" to="/">
                    <span class="admin-sidebar__brand-mark">
                      <Boxes :size="16" />
                    </span>
                    <span>Monday</span>
                  </RouterLink>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarHeader>

          <SidebarContent>
            <SidebarGroup
              v-for="group in navigationGroups"
              :key="group.label"
              class="admin-sidebar__group"
            >
              <SidebarGroupLabel class="admin-sidebar__group-label">
                {{ group.label }}
              </SidebarGroupLabel>

              <SidebarGroupContent>
                <SidebarMenu>
                  <SidebarMenuItem
                    v-for="item in group.items"
                    :key="item.label"
                  >
                    <SidebarMenuButton
                      class="admin-sidebar__item"
                      :is-active="item.label === 'Produkty'"
                      :title="item.label"
                    >
                      <component :is="item.icon" />
                      <span>{{ item.label }}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>

          <SidebarFooter>
            <SidebarMenu>
              <SidebarMenuItem class="admin-sidebar__user-row">
                <SidebarMenuButton class="admin-sidebar__user" as="div">
                  <Avatar
                    class="admin-sidebar__avatar"
                    :image="userAvatarUrl"
                    :label="userAvatarUrl ? undefined : userInitial"
                    shape="circle"
                  />
                  <span>{{ username }}</span>
                </SidebarMenuButton>

                <button
                  class="admin-sidebar__logout"
                  type="button"
                  aria-label="Wyloguj"
                  title="Wyloguj"
                  @click="logout"
                >
                  <LogOut :size="16" />
                </button>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarFooter>
        </SidebarPanel>
      </SidebarAside>
    </Sidebar>
  </SidebarLayout>
</template>

<style scoped>
.admin-shell {
  min-height: 100vh;
  background: var(--color-white);
}

.admin-sidebar__panel {
  width: var(--px-sidebar-width, 312px);
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  border-right: 1px solid #e4e9f2;
  background: var(--color-white);
  transition: width 0.24s ease;
}

.admin-sidebar[data-state='collapsed'] .admin-sidebar__panel {
  width: var(--px-sidebar-width-icon, 64px);
}

.admin-sidebar :deep(.p-sidebar-header) {
  flex: 0 0 auto;
  padding: 14px 13px 20px;
}

.admin-sidebar :deep(.p-sidebar-content) {
  min-height: 0;
  flex: 1 1 auto;
  overflow: hidden auto;
  padding: 0 13px;
}

.admin-sidebar :deep(.p-sidebar-footer) {
  flex: 0 0 auto;
  margin-top: auto;
  padding: 16px 13px 18px;
}

.admin-sidebar :deep(.p-sidebar-menu) {
  display: grid;
  gap: 3px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.admin-sidebar :deep(.p-sidebar-menu-item) {
  min-width: 0;
}

.admin-sidebar__brand,
.admin-sidebar__item,
.admin-sidebar__user {
  min-height: 34px;
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: #13213a;
  font-size: 0.91rem;
  font-weight: 600;
}

.admin-sidebar__brand {
  padding: 0 4px;
  color: #14213d;
  font-size: 0.92rem;
  font-weight: 800;
}

.admin-sidebar__brand-link {
  min-width: 0;
  display: inline-flex;
  align-items: center;
  gap: 10px;
  color: inherit;
  text-decoration: none;
}

.admin-sidebar__brand-mark {
  width: 24px;
  height: 24px;
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  border-radius: 6px;
  background: #6747f5;
  color: var(--color-white);
}

.admin-sidebar__group {
  padding-bottom: 20px;
}

.admin-sidebar__group-label {
  min-height: 28px;
  display: flex;
  align-items: center;
  padding: 0 8px;
  color: #516079;
  font-size: 0.78rem;
  font-weight: 650;
  letter-spacing: 0;
}

.admin-sidebar__item {
  padding: 0 10px;
}

.admin-sidebar__item svg {
  width: 15px;
  height: 15px;
  flex: 0 0 auto;
  color: #8ba0bd;
  stroke-width: 1.8;
}

.admin-sidebar__item:hover,
.admin-sidebar__item[data-active='true'] {
  background: var(--color-primary-50);
  color: var(--app-primary);
  box-shadow: inset 3px 0 0 var(--app-primary);
}

.admin-sidebar__item:hover svg,
.admin-sidebar__item[data-active='true'] svg {
  color: var(--app-primary);
}

.admin-sidebar[data-state='collapsed'] .admin-sidebar__brand,
.admin-sidebar[data-state='collapsed'] .admin-sidebar__item,
.admin-sidebar[data-state='collapsed'] .admin-sidebar__user {
  justify-content: center;
  gap: 0;
  width: 38px;
  padding: 0;
}

.admin-sidebar[data-state='collapsed'] .admin-sidebar__brand-link {
  justify-content: center;
  gap: 0;
}

.admin-sidebar[data-state='collapsed'] .admin-sidebar__brand-link > span:last-child,
.admin-sidebar[data-state='collapsed'] .admin-sidebar__group-label,
.admin-sidebar[data-state='collapsed'] .admin-sidebar__item span,
.admin-sidebar[data-state='collapsed'] .admin-sidebar__user span {
  display: none;
}

.admin-sidebar__user-row {
  position: relative;
}

.admin-sidebar__user {
  padding: 0 36px 0 4px;
}

.admin-sidebar__avatar {
  width: 28px;
  height: 28px;
  flex: 0 0 auto;
  background: #eef2f7;
  color: #26364f;
  font-size: 0.76rem;
  font-weight: 750;
}

.admin-sidebar__logout {
  position: absolute;
  top: 50%;
  right: 0;
  width: 32px;
  height: 32px;
  display: grid;
  place-items: center;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: #8ba0bd;
  cursor: pointer;
  opacity: 0.75;
  transform: translateY(-50%);
}

.admin-sidebar__logout:hover {
  background: #fff1f1;
  color: var(--app-danger);
  opacity: 1;
}

.admin-sidebar[data-state='collapsed'] .admin-sidebar__logout {
  display: none;
}
</style>
