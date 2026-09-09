<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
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
import SidebarMain from 'primevue/sidebarmain'
import SidebarMenu from 'primevue/sidebarmenu'
import SidebarMenuButton from 'primevue/sidebarmenubutton'
import SidebarMenuItem from 'primevue/sidebarmenuitem'
import SidebarPanel from 'primevue/sidebarpanel'
import SidebarSpacer from 'primevue/sidebarspacer'

import { useAuthStore } from '@/stores/auth.store'
import { resolveBackendAssetUrl } from '@/utils/resolveBackendAssetUrl'
import ContractorsAdminSection from './components/contractors/ContractorsAdminSection.vue'
import AdminAnnouncementsSection from './components/announcements/AdminAnnouncementsSection.vue'
import ProductsAdminSection from './components/products/ProductsAdminSection.vue'
import AdminStatisticsSection from './components/statistics/AdminStatisticsSection.vue'

type AdminSection = 'products' | 'contractors' | 'announcements' | 'statistics'

type AdminNavigationItem = {
  label: string
  icon: LucideIcon
  section?: AdminSection
}

type AdminNavigationGroup = {
  label: string
  items: AdminNavigationItem[]
}

const router = useRouter()
const authStore = useAuthStore()
const activeSection = ref<AdminSection>('products')

const navigationGroups: AdminNavigationGroup[] = [
  {
    label: 'Katalog',
    items: [
      { label: 'Produkty', icon: Package, section: 'products' },
      { label: 'Kontrahenci', icon: Building2, section: 'contractors' },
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
      { label: 'Ogłoszenia', icon: Bell, section: 'announcements' },
    ],
  },
  {
    label: 'System',
    items: [
      { label: 'Statystyki', icon: BarChart3, section: 'statistics' },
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

function selectSection(section?: AdminSection): void {
  if (!section) return

  activeSection.value = section
}

function openUserProfile(): void {
  void router.push({ name: 'settings' })
}
</script>

<template>
  <SidebarLayout class="admin-shell">
    <Sidebar
      id="admin-sidebar"
      variant="sidebar"
      collapsible="none"
      side="left"
      class="admin-sidebar"
    >
      <SidebarSpacer />
      <SidebarAside>
        <SidebarPanel>
          <SidebarHeader>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton class="admin-sidebar__brand">
                  <span class="admin-sidebar__brand-mark">
                    <img
                      src="@/assets/images/favicon-reperaturki.svg"
                      alt="Logo"
                      width="24"
                      height="24"
                    />
                  </span>
                  <span>Monday</span>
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
                  <SidebarMenuItem v-for="item in group.items" :key="item.label">
                    <SidebarMenuButton
                      class="admin-sidebar__item"
                      :is-active="item.section === activeSection"
                      :title="item.label"
                      :disabled="!item.section"
                      @click="selectSection(item.section)"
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
                <SidebarMenuButton
                  class="admin-sidebar__user"
                  title="Przejdź do profilu"
                  @click="openUserProfile"
                >
                  <Avatar
                    class="admin-sidebar__avatar"
                    :image="userAvatarUrl"
                    :label="userAvatarUrl ? undefined : userInitial"
                    shape="circle"
                  />
                  <span>{{ username }}</span>
                </SidebarMenuButton>

                <button
                  type="button"
                  class="admin-sidebar__logout"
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

    <SidebarMain class="admin-main">
      <ProductsAdminSection v-if="activeSection === 'products'" />
      <ContractorsAdminSection v-else-if="activeSection === 'contractors'" />
      <AdminAnnouncementsSection v-else-if="activeSection === 'announcements'" />
      <AdminStatisticsSection v-else-if="activeSection === 'statistics'" />
    </SidebarMain>
  </SidebarLayout>
</template>

<style scoped>
.admin-shell {
  min-height: 100vh;
  background: var(--color-white);
}

.admin-main {
  min-width: 0;
  min-height: 100vh;
}

.admin-sidebar {
  position: sticky;
  top: 0;
  align-self: flex-start;
  height: 100vh;
  max-height: 100vh;
}

.admin-sidebar__brand,
.admin-sidebar__item,
.admin-sidebar__user {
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

.admin-sidebar__brand-mark {
  width: 24px;
  height: 24px;
  display: grid;
  place-items: center;
  flex: 0 0 auto;
}

.admin-sidebar__brand-mark img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.admin-sidebar__group-label {
  color: #516079;
  font-size: 0.78rem;
  font-weight: 650;
  letter-spacing: 0;
}

.admin-sidebar__item:disabled {
  cursor: default;
  opacity: 0.48;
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

.admin-sidebar__avatar {
  width: 24px;
  height: 24px;
  flex: 0 0 auto;
  background: #eef2f7;
  color: #26364f;
  font-size: 0.76rem;
  font-weight: 750;
}

.admin-sidebar__user-row {
  min-width: 0;
  min-height: 40px;
  display: flex;
  align-items: center;
}

.admin-sidebar__user {
  min-width: 0;
  flex: 1 1 auto;
  padding: 0 4px;
}

.admin-sidebar__logout {
  position: static;
  flex: 0 0 32px;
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
}

.admin-sidebar__logout:hover {
  background: #fff1f1;
  color: var(--app-danger);
  opacity: 1;
}
</style>
