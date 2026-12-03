<script setup lang="ts">
import { computed, defineAsyncComponent, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  BarChart3,
  Bell,
  Boxes,
  Building2,
  ChevronDown,
  Factory,
  Files,
  Gauge,
  LogOut,
  Map,
  Package,
  Printer,
  Palette,
  Settings2,
  ShieldCheck,
  Ticket,
  Truck,
  UsersRound,
  Warehouse,
  Zap,
  type LucideIcon,
} from '@lucide/vue'
import ContextMenu from 'primevue/contextmenu'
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
import SidebarMenuSub from 'primevue/sidebarmenusub'
import SidebarMenuSubButton from 'primevue/sidebarmenusubbutton'
import SidebarMenuSubItem from 'primevue/sidebarmenusubitem'
import SidebarPanel from 'primevue/sidebarpanel'
import SidebarSpacer from 'primevue/sidebarspacer'

import { driverRoleSlug } from '@/constants/drivers/drivers.const'
import { useAuthStore } from '@/stores/auth.store'
import { resolveBackendAssetUrl } from '@/utils/media/resolveBackendAssetUrl'
import AppImage from '@/components/common/AppImage.vue'
import { getInitial } from '@/utils/formatting/stringUtils'
import type { LocationKind } from '@/types/locations/responses/locations.response.types'
import type { PrintSourceKind } from '@/types/print-jobs/responses/printJobs.response.types'

const ProductsAdminSection = defineAsyncComponent(
  () => import('./sections/products/ProductsAdminSection.vue'),
)
const ContainersAdminSection = defineAsyncComponent(
  () => import('./sections/products/ContainersAdminSection.vue'),
)
const ContractorsAdminSection = defineAsyncComponent(
  () => import('./sections/contractors/ContractorsAdminSection.vue'),
)
const AdminAnnouncementsSection = defineAsyncComponent(
  () => import('./sections/announcements/AdminAnnouncementsSection.vue'),
)
const AdminStatisticsSection = defineAsyncComponent(
  () => import('./sections/statistics/AdminStatisticsSection.vue'),
)
const AdminPerformanceStatisticsSection = defineAsyncComponent(
  () => import('./sections/statistics/AdminPerformanceStatisticsSection.vue'),
)
const AdminPrintJobsSection = defineAsyncComponent(
  () => import('./sections/print-jobs/AdminPrintJobsSection.vue'),
)
const AdminTicketsSection = defineAsyncComponent(
  () => import('./sections/tickets/AdminTicketsSection.vue'),
)
const AdminPermissionsSection = defineAsyncComponent(
  () => import('./sections/permissions/AdminPermissionsSection.vue'),
)
const AdminLocationsSection = defineAsyncComponent(
  () => import('./sections/locations/AdminLocationsSection.vue'),
)
const AdminLocationsMapSection = defineAsyncComponent(
  () => import('./sections/locations/maps/AdminLocationsMapSection.vue'),
)
const AdminDepartmentsSection = defineAsyncComponent(
  () => import('./sections/departments/AdminDepartmentsSection.vue'),
)
const AdminStatusesSection = defineAsyncComponent(
  () => import('./sections/statuses/AdminStatusesSection.vue'),
)
const AdminMachinesSection = defineAsyncComponent(
  () => import('./sections/machines/AdminMachinesSection.vue'),
)
const AdminDocumentsSection = defineAsyncComponent(
  () => import('./sections/documents/AdminDocumentsSection.vue'),
)

const AdminDriverTransportsSection = defineAsyncComponent(
  () => import('./sections/drivers/AdminDriverTransportsSection.vue'),
)
const AdminDriverTriggersSection = defineAsyncComponent(
  () => import('./sections/drivers/AdminDriverTriggersSection.vue'),
)

const driverAdminSections = {
  transports: 'drivers-transports',
  triggers: 'drivers-triggers',
  drivers: 'drivers-users',
} as const

type AdminSection =
  | 'products'
  | 'containers'
  | 'contractors'
  | 'announcements'
  | 'statistics'
  | 'performance-statistics'
  | 'print-jobs'
  | 'locations'
  | 'locations-map'
  | 'tickets'
  | 'permission-users'
  | 'permission-roles'
  | 'departments'
  | 'statuses'
  | 'machines'
  | 'documents'
  | (typeof driverAdminSections)[keyof typeof driverAdminSections]

type AdminNavigationItem = {
  label: string
  icon: LucideIcon
  section?: AdminSection
  printSource?: PrintSourceKind
  locationKind?: LocationKind
  children?: AdminNavigationItem[]
}

type AdminNavigationGroup = {
  label: string
  items: AdminNavigationItem[]
}

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()
const easterEggContextMenu = ref<InstanceType<typeof ContextMenu> | null>(null)
const easterEggContextMenuItems = [
  {
    label: 'Easter Egg 🥚',
    command: () => {
      void router.push({ name: 'admin-easter-egg' })
    },
  },
]
const activeSection = ref<AdminSection>(
  Object.entries(driverAdminSections).find(([view]) => view === route.query.driversView)?.[1] ??
    (route.query.locationsMap
      ? 'locations-map'
      : route.query.locationType
        ? 'locations'
        : route.query.source
          ? 'print-jobs'
          : route.query.statisticsView === 'performance'
            ? 'performance-statistics'
            : route.query.permissionsView === 'roles'
              ? 'permission-roles'
              : route.query.permissionsView === 'users'
                ? 'permission-users'
                : 'products'),
)
const expandedNavigationItems = ref<Record<string, boolean>>({
  Produkty: false,
  Transport: route.query.driversView !== undefined,
  'Kolejka druku': route.query.source !== undefined,
  'Oddziały firmy':
    route.query.locationType !== undefined || route.query.locationsMap !== undefined,
  Statystyki: route.query.statisticsView === 'performance',
  Uprawnienia: route.query.permissionsView === 'users' || route.query.permissionsView === 'roles',
})

const navigationGroups: AdminNavigationGroup[] = [
  {
    label: 'Katalog',
    items: [
      {
        label: 'Produkty',
        icon: Package,
        children: [
          { label: 'Produkty', icon: Package, section: 'products' },
          { label: 'Jednostki pomocnicze', icon: Boxes, section: 'containers' },
        ],
      },
      { label: 'Kontrahenci', icon: Building2, section: 'contractors' },
    ],
  },
  {
    label: 'Struktura firmy',
    items: [
      {
        label: 'Oddziały firmy',
        icon: Boxes,
        children: [
          {
            label: 'Produkcja',
            icon: Factory,
            section: 'locations',
            locationKind: 'production-site',
          },
          { label: 'Magazyn', icon: Warehouse, section: 'locations', locationKind: 'warehouse' },
          { label: 'Mapa oddziałów', icon: Map, section: 'locations-map' },
        ],
      },
    ],
  },
  {
    label: 'Operacje',
    items: [
      { label: 'Dokumenty', icon: Files, section: 'documents' },
      { label: 'Maszyny', icon: Zap, section: 'machines' },
      {
        label: 'Transport',
        icon: Truck,
        children: [
          { label: 'Transporty', icon: Truck, section: driverAdminSections.transports },
          { label: 'Triggery', icon: Zap, section: driverAdminSections.triggers },
          { label: 'Kierowcy', icon: UsersRound, section: driverAdminSections.drivers },
        ],
      },
      {
        label: 'Kolejka druku',
        icon: Printer,
        children: [
          {
            label: 'Produkcja',
            icon: Factory,
            section: 'print-jobs',
            printSource: 'production-site',
          },
          { label: 'Magazyn', icon: Warehouse, section: 'print-jobs', printSource: 'warehouse' },
        ],
      },
    ],
  },
  {
    label: 'Komunikacja',
    items: [
      { label: 'Zgłoszenia', icon: Ticket, section: 'tickets' },
      { label: 'Ogłoszenia', icon: Bell, section: 'announcements' },
    ],
  },
  {
    label: 'System',
    items: [
      {
        label: 'Statystyki',
        icon: BarChart3,
        children: [
          { label: 'Przegląd', icon: BarChart3, section: 'statistics' },
          { label: 'Wydajność', icon: Gauge, section: 'performance-statistics' },
        ],
      },
      { label: 'Działy', icon: Settings2, section: 'departments' },
      { label: 'Statusy', icon: Palette, section: 'statuses' },
      {
        label: 'Uprawnienia',
        icon: ShieldCheck,
        children: [
          { label: 'Użytkownicy', icon: UsersRound, section: 'permission-users' },
          { label: 'Role', icon: ShieldCheck, section: 'permission-roles' },
        ],
      },
    ],
  },
]

const userAvatarUrl = computed(() => resolveBackendAssetUrl(authStore.user?.avatar))
const userInitial = computed(() => getInitial(authStore.user?.username))
const username = computed(() => authStore.user?.username ?? 'Administrator')

async function logout(): Promise<void> {
  await authStore.logout()
  await router.push('/login')
}

function isNavigationItemActive(item: AdminNavigationItem): boolean {
  if (item.children) return item.children.some(isNavigationItemActive)
  if (!item.section || item.section !== activeSection.value) return false
  if (item.printSource) {
    return (
      item.printSource === (route.query.source === 'warehouse' ? 'warehouse' : 'production-site')
    )
  }
  if (item.locationKind) {
    return (
      item.locationKind ===
      (route.query.locationType === 'warehouse' ? 'warehouse' : 'production-site')
    )
  }

  return true
}

function isNavigationItemExpanded(label: string): boolean {
  return expandedNavigationItems.value[label] ?? false
}

function setNavigationItemExpanded(label: string, expanded: boolean): void {
  expandedNavigationItems.value = { ...expandedNavigationItems.value, [label]: expanded }
}

function selectSection(
  section?: AdminSection,
  printSource?: PrintSourceKind,
  locationKind?: LocationKind,
): void {
  if (!section) return

  activeSection.value = section
  const driversView = Object.entries(driverAdminSections).find(
    ([, value]) => value === section,
  )?.[0]
  if (driversView) {
    void router.replace({
      query: {
        ...route.query,
        driversView,
        source: undefined,
        locationType: undefined,
        locationsMap: undefined,
        statisticsView: undefined,
        permissionsView: undefined,
      },
    })
    return
  }
  if (section === 'print-jobs') {
    void router.replace({
      query: {
        ...route.query,
        driversView: undefined,
        source: printSource ?? 'production-site',
        locationType: undefined,
      },
    })
    return
  }
  if (section === 'locations') {
    void router.replace({
      query: {
        ...route.query,
        driversView: undefined,
        source: undefined,
        locationType: locationKind ?? 'production-site',
        locationsMap: undefined,
        permissionsView: undefined,
      },
    })
    return
  }
  if (section === 'locations-map') {
    void router.replace({
      query: {
        ...route.query,
        driversView: undefined,
        source: undefined,
        locationType: undefined,
        locationsMap: 'true',
      },
    })
    return
  }

  if (section === 'performance-statistics') {
    void router.replace({
      query: {
        ...route.query,
        driversView: undefined,
        source: undefined,
        locationType: undefined,
        locationsMap: undefined,
        statisticsView: 'performance',
        permissionsView: undefined,
      },
    })
    return
  }

  if (section === 'permission-roles') {
    void router.replace({
      query: {
        ...route.query,
        driversView: undefined,
        source: undefined,
        locationType: undefined,
        locationsMap: undefined,
        statisticsView: undefined,
        permissionsView: 'roles',
      },
    })
    return
  }

  if (section === 'permission-users') {
    void router.replace({
      query: {
        ...route.query,
        driversView: undefined,
        source: undefined,
        locationType: undefined,
        locationsMap: undefined,
        statisticsView: undefined,
        permissionsView: 'users',
      },
    })
    return
  }

  void router.replace({
    query: {
      ...route.query,
      driversView: undefined,
      source: undefined,
      locationType: undefined,
      locationsMap: undefined,
      statisticsView: undefined,
      permissionsView: undefined,
    },
  })
}

function openUserProfile(): void {
  void router.push({ name: 'settings' })
}

function goHome(): void {
  void router.push('/')
}

function openEasterEggContextMenu(event: MouseEvent): void {
  easterEggContextMenu.value?.show(event)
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
                <SidebarMenuButton
                  class="admin-sidebar__brand"
                  title="Przejdź do strony głównej"
                  @click="goHome"
                >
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
                  <SidebarMenuItem
                    v-for="item in group.items"
                    :key="item.label"
                    :collapsible="Boolean(item.children)"
                    :open="item.children ? isNavigationItemExpanded(item.label) : undefined"
                    @update:open="setNavigationItemExpanded(item.label, $event)"
                  >
                    <SidebarMenuButton
                      class="admin-sidebar__item"
                      :is-active="isNavigationItemActive(item)"
                      :title="item.label"
                      :disabled="!item.section && !item.children"
                      @click="!item.children && selectSection(item.section, item.printSource)"
                    >
                      <component :is="item.icon" />
                      <span>{{ item.label }}</span>
                      <ChevronDown
                        v-if="item.children"
                        class="admin-sidebar__expand-icon"
                        :class="{ 'is-expanded': isNavigationItemExpanded(item.label) }"
                      />
                    </SidebarMenuButton>

                    <SidebarMenuSub v-if="item.children" class="admin-sidebar__sub-menu">
                      <SidebarMenuSubItem v-for="child in item.children" :key="child.label">
                        <SidebarMenuSubButton
                          class="admin-sidebar__sub-button"
                          :is-active="isNavigationItemActive(child)"
                          :title="child.label"
                          @click="
                            selectSection(child.section, child.printSource, child.locationKind)
                          "
                        >
                          <component :is="child.icon" />
                          <span>{{ child.label }}</span>
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>
                    </SidebarMenuSub>
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>

          <SidebarFooter @contextmenu.prevent="openEasterEggContextMenu">
            <SidebarMenu>
              <SidebarMenuItem class="admin-sidebar__user-row">
                <SidebarMenuButton
                  class="admin-sidebar__user"
                  title="Przejdź do profilu"
                  @click="openUserProfile"
                >
                  <AppImage
                    class="admin-sidebar__avatar"
                    :source="userAvatarUrl"
                    :alt="`Zdjęcie profilowe: ${username}`"
                    :fallback-text="userInitial"
                    fit="cover"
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
      <ContainersAdminSection v-else-if="activeSection === 'containers'" />
      <ContractorsAdminSection v-else-if="activeSection === 'contractors'" />
      <AdminAnnouncementsSection v-else-if="activeSection === 'announcements'" />
      <AdminStatisticsSection v-else-if="activeSection === 'statistics'" />
      <AdminPerformanceStatisticsSection v-else-if="activeSection === 'performance-statistics'" />
      <AdminPrintJobsSection v-else-if="activeSection === 'print-jobs'" />
      <AdminLocationsSection v-else-if="activeSection === 'locations'" />
      <AdminLocationsMapSection v-else-if="activeSection === 'locations-map'" />
      <AdminTicketsSection v-else-if="activeSection === 'tickets'" />
      <AdminPermissionsSection
        v-else-if="activeSection === 'permission-users' || activeSection === 'permission-roles'"
        :active-tab="activeSection === 'permission-users' ? 'users' : 'roles'"
      />
      <AdminDepartmentsSection v-else-if="activeSection === 'departments'" />
      <AdminStatusesSection v-else-if="activeSection === 'statuses'" />
      <AdminMachinesSection v-else-if="activeSection === 'machines'" />
      <AdminDocumentsSection v-else-if="activeSection === 'documents'" />
      <AdminDriverTransportsSection v-else-if="activeSection === driverAdminSections.transports" />
      <AdminDriverTriggersSection v-else-if="activeSection === driverAdminSections.triggers" />
      <AdminPermissionsSection
        v-else-if="activeSection === driverAdminSections.drivers"
        active-tab="users"
        :role-slug="driverRoleSlug"
        title="Kierowcy"
        eyebrow="Transport"
        description="Konta kierowców korzystających z aplikacji mobilnej i obsługujących transporty."
        create-user-label="Dodaj kierowcę"
      />
    </SidebarMain>

    <ContextMenu ref="easterEggContextMenu" :model="easterEggContextMenuItems" />
  </SidebarLayout>
</template>

<style scoped>
.admin-shell {
  min-height: 100vh;
  background: var(--app-surface);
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
  color: var(--app-text-heading);
  font-size: 0.91rem;
  font-weight: 600;
}

.admin-sidebar__brand {
  padding: 0 4px;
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
  color: var(--app-text-soft);
  font-size: 0.78rem;
  font-weight: 650;
  letter-spacing: 0;
}

.admin-sidebar__item:disabled {
  cursor: default;
  opacity: var(--app-opacity-disabled);
}

.admin-sidebar__item svg {
  width: 15px;
  height: 15px;
  flex: 0 0 auto;
  color: #8ba0bd;
  stroke-width: 1.8;
}

.admin-sidebar__expand-icon {
  margin-left: auto;
  transition: transform 0.16s ease;
}

.admin-sidebar__expand-icon.is-expanded {
  transform: rotate(180deg);
}

.admin-sidebar__sub-button {
  width: 100%;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: var(--app-text-soft);
  font-size: 0.85rem;
  font-weight: 600;
}

.admin-sidebar__sub-button:hover,
.admin-sidebar__sub-button[data-active='true'] {
  background: var(--app-primary-bg);
  color: var(--app-primary);
}

.admin-sidebar__sub-button svg {
  width: 14px;
  height: 14px;
  color: #8ba0bd;
}

.admin-sidebar__item:hover,
.admin-sidebar__item[data-active='true'] {
  background: var(--app-primary-bg);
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
  overflow: hidden;
  border-radius: 50%;
  background: var(--app-surface-muted);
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
  border-radius: var(--app-radius-pill);
  background: transparent;
  color: #8ba0bd;
  cursor: pointer;
  opacity: 0.75;
}

.admin-sidebar__logout:hover {
  background: var(--app-danger-bg);
  color: var(--app-danger);
  opacity: 1;
}
</style>
