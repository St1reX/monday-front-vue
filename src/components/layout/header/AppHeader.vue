<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink, useRoute, useRouter, type RouteLocationRaw } from 'vue-router'
import {
  Archive,
  ArrowLeft,
  Bell,
  Boxes,
  ClipboardList,
  CircleHelp,
  DraftingCompass,
  LayoutDashboard,
  Layers3,
  LogOut,
  Menu,
  Moon,
  PackageSearch,
  RadioTower,
  Sun,
  Truck,
  Warehouse,
  type LucideIcon,
} from '@lucide/vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import Drawer from 'primevue/drawer'
import OverlayBadge from 'primevue/overlaybadge'
import { useToast } from 'primevue/usetoast'

import { notificationSocketEvents } from '@/sockets/notifications/notificationsSocketEvents.const'
import {
  driversAccess,
  dxfLibraryAccess,
  materialsAccess,
  ordersAccess,
  shortagesAccess,
  warehouseAccess,
} from '@/constants/access'
import type { AppNavigationKey } from '@/router/routeMeta.types'
import type { AccessRequirement } from '@/composables/auth/useRequireAccess'
import { useAuthStore } from '@/stores/auth.store'
import { useRequireAccess } from '@/composables/auth/useRequireAccess'
import { notificationsApiClient } from '@/api/notifications/NotificationsApiClient'
import { useSocketEvent } from '@/composables/socket/useSocketEvent'
import { toggleAppColorScheme, useAppColorScheme } from '@/composables/ui/useAppColorScheme'
import { useAppTour } from '@/composables/ui/useAppTour'
import type { Notification } from '@/types/notifications/responses/notifications.response.types'
import { getAppTour } from '@/tutorials/appTours'
import { resolveBackendAssetUrl } from '@/utils/media/resolveBackendAssetUrl'
import AppImage from '@/components/common/AppImage.vue'
import { getInitial } from '@/utils/formatting/stringUtils'
import BackendHealthDialog from './BackendHealthDialog.vue'
import NotificationsDrawer from './NotificationsDrawer.vue'

type NavigationItem = {
  key: AppNavigationKey
  label: string
  icon: LucideIcon
  to?: RouteLocationRaw
  departmentRouteName?: 'orders-menu' | 'shortages'
  access?: AccessRequirement
  disabled?: boolean
}

const route = useRoute()
const router = useRouter()
const toast = useToast()
const authStore = useAuthStore()
const { canAccess } = useRequireAccess()
const colorScheme = useAppColorScheme()
const isDarkMode = computed(() => colorScheme.value === 'dark')
const themeToggleTitle = computed(() =>
  isDarkMode.value ? 'Włącz jasny motyw' : 'Włącz ciemny motyw',
)
const logoutSuccessVisible = ref(false)
const backendHealthVisible = ref(false)
const notificationsVisible = ref(false)
const navigationDrawerVisible = ref(false)
const notifications = ref<Notification[]>([])
const notificationsLoading = ref(false)
let logoutRedirectTimeout: ReturnType<typeof window.setTimeout> | undefined
const unreadNotificationsCount = computed(() => notifications.value.length)

const navigationItems = computed<NavigationItem[]>(() => [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, to: '/' },
  {
    key: 'orders',
    label: 'Zamówienia',
    icon: ClipboardList,
    departmentRouteName: 'orders-menu',
    access: ordersAccess.menu,
  },
  {
    key: 'shortages',
    label: 'Braki',
    icon: PackageSearch,
    departmentRouteName: 'shortages',
    access: shortagesAccess.page,
  },
  {
    key: 'materials',
    label: 'Materiały',
    icon: Layers3,
    to: '/materialy',
    access: materialsAccess.page,
  },
  {
    key: 'dxf-library',
    label: 'DXF',
    icon: DraftingCompass,
    to: '/biblioteka-dxf',
    access: dxfLibraryAccess.page,
  },
  {
    key: 'archive',
    label: 'Archiwum',
    icon: Archive,
    to: '/archiwum',
    access: warehouseAccess.archive,
  },
  { key: 'transports', label: 'Transporty', icon: Truck, to: '/transporty', access: driversAccess.read },
  {
    key: 'warehouse',
    label: 'Magazyn',
    icon: Warehouse,
    to: '/magazyn/zamowienia',
    access: warehouseAccess.page,
  },
])

const activeNavigationKey = computed(() => route.meta.navigationKey)
const activeDepartmentSlug = computed<string | undefined>(() => {
  const currentDepartmentSlug = String(route.params.department ?? '')
  const accessibleDepartments = authStore.user?.access.departments ?? []

  return accessibleDepartments.some(
    ({ departmentSlug }) => departmentSlug === currentDepartmentSlug,
  )
    ? currentDepartmentSlug
    : accessibleDepartments[0]?.departmentSlug
})
const navigationItemsWithAccess = computed(() =>
  navigationItems.value.map((navigationItem) => ({
    ...navigationItem,
    isAvailable:
      Boolean(
        navigationItem.to || (navigationItem.departmentRouteName && activeDepartmentSlug.value),
      ) &&
      (!navigationItem.access || canAccess(navigationItem.access)) &&
      !navigationItem.disabled,
  })),
)
const showBackButton = computed(() => route.meta.showBack !== false && route.name !== 'home')
const userAvatarUrl = computed(() => resolveBackendAssetUrl(authStore.user?.avatar))
const userInitial = computed(() => getInitial(authStore.user?.username))
const currentTour = computed(() => getAppTour(route.meta.tourId))
const showTourButton = computed(() => Boolean(currentTour.value?.steps.length))
const showBackendHealthButton = computed(() => authStore.canManageAllDepartments)
const tour = useAppTour(() => currentTour.value?.steps ?? [])

onBeforeUnmount(() => {
  if (logoutRedirectTimeout) {
    window.clearTimeout(logoutRedirectTimeout)
  }
})

onMounted(() => {
  void loadUnreadNotifications()
})

useSocketEvent(notificationSocketEvents.created, () => {
  void loadUnreadNotifications(true)
})

async function loadUnreadNotifications(showNewNotifications = false): Promise<void> {
  notificationsLoading.value = true

  try {
    const previousNotificationIds = new Set(notifications.value.map(({ id }) => id))
    const unreadNotifications = await notificationsApiClient.getUnreadNotifications()
    notifications.value = unreadNotifications

    if (showNewNotifications) {
      unreadNotifications
        .filter((notification) => !previousNotificationIds.has(notification.id))
        .forEach((notification) => {
          toast.add({
            group: 'notifications',
            severity: notification.type === 'warning' ? 'warn' : notification.type,
            summary: notification.title,
            detail: notification.message,
            life: 7_000,
          })
        })
    }
  } finally {
    notificationsLoading.value = false
  }
}

async function markAllNotificationsAsRead(): Promise<void> {
  if (!notifications.value.length) return

  notificationsLoading.value = true
  try {
    await notificationsApiClient.markAllAsRead()
    notifications.value = []
  } finally {
    notificationsLoading.value = false
  }
}

async function openNotification(notification: Notification): Promise<void> {
  await notificationsApiClient.markAsRead(notification.id)
  notifications.value = notifications.value.filter(({ id }) => id !== notification.id)
  notificationsVisible.value = false

  if (notification.link) {
    await router.push(notification.link)
  }
}

async function goBack(): Promise<void> {
  if (route.meta.backTo) {
    await router.push(route.meta.backTo)
    return
  }

  if (window.history.length > 1) {
    router.back()
    return
  }

  await router.push('/')
}

async function logout(): Promise<void> {
  await authStore.logout()
  logoutSuccessVisible.value = true
  logoutRedirectTimeout = window.setTimeout(() => {
    window.location.assign('/login')
  }, 900)
}

function getNavigationRoute(item: NavigationItem): RouteLocationRaw {
  if (item.to) return item.to

  return {
    name: item.departmentRouteName,
    params: { department: activeDepartmentSlug.value },
  }
}

function getUnavailableNavigationTitle(item: NavigationItem): string {
  return item.disabled ? 'Widok w przygotowaniu' : 'Brak dostępu'
}

function startTour(): void {
  tour.start()
}

function closeNavigationDrawer(): void {
  navigationDrawerVisible.value = false
}

function openNotificationsFromNavigationDrawer(): void {
  closeNavigationDrawer()
  notificationsVisible.value = true
}

function openBackendHealthFromNavigationDrawer(): void {
  closeNavigationDrawer()
  backendHealthVisible.value = true
}

function startTourFromNavigationDrawer(): void {
  closeNavigationDrawer()
  startTour()
}

function logoutFromNavigationDrawer(): void {
  closeNavigationDrawer()
  void logout()
}
</script>

<template>
  <header class="app-header">
    <div class="app-header__inner">
      <div class="app-header__title-group">
        <Button
          v-if="showBackButton"
          class="app-header__control"
          type="button"
          aria-label="Wróć"
          title="Wróć"
          text
          @click="goBack"
        >
          <ArrowLeft :size="18" />
        </Button>

        <RouterLink to="/" class="app-header__logo" aria-label="Strona główna">
          <img src="/assets/global/reperaturki_logotype.png" alt="Reperaturki" />
        </RouterLink>

        <Button
          class="app-header__control app-header__menu-control"
          type="button"
          aria-label="Otwórz menu"
          title="Menu"
          text
          @click="navigationDrawerVisible = true"
        >
          <Menu :size="20" />
        </Button>
      </div>

      <nav class="app-header__nav" aria-label="Główna nawigacja">
        <template v-for="item in navigationItemsWithAccess" :key="item.key">
          <RouterLink
            v-if="item.isAvailable"
            class="app-header__nav-item"
            :class="{ 'is-active': activeNavigationKey === item.key }"
            :to="getNavigationRoute(item)"
            :title="item.label"
          >
            <component :is="item.icon" :size="16" />
            <span>{{ item.label }}</span>
          </RouterLink>
          <button
            v-else
            class="app-header__nav-item is-disabled"
            type="button"
            disabled
            :title="getUnavailableNavigationTitle(item)"
          >
            <component :is="item.icon" :size="16" />
            <span>{{ item.label }}</span>
          </button>
        </template>
      </nav>

      <div class="app-header__actions">
        <OverlayBadge
          class="app-header__notification"
          :value="unreadNotificationsCount"
          severity="danger"
        >
          <Button
            class="app-header__control"
            :class="{ 'is-active': notificationsVisible }"
            type="button"
            title="Powiadomienia"
            aria-label="Powiadomienia"
            text
            @click="notificationsVisible = true"
          >
            <Bell :size="18" />
          </Button>
        </OverlayBadge>

        <Button
          v-if="showBackendHealthButton"
          class="app-header__control"
          :class="{ 'is-active': backendHealthVisible }"
          type="button"
          title="Status usług"
          aria-label="Status usług"
          text
          @click="backendHealthVisible = true"
        >
          <RadioTower :size="18" />
        </Button>

        <RouterLink
          class="app-header__user"
          :class="{ 'is-active': activeNavigationKey === 'settings' }"
          to="/ustawienia"
          title="Ustawienia konta"
        >
          <AppImage
            class="app-header__avatar"
            :source="userAvatarUrl"
            :alt="`Zdjęcie profilowe: ${authStore.user?.username ?? 'Użytkownik'}`"
            :fallback-text="userInitial"
            fit="cover"
          />
          <span class="app-header__username">{{ authStore.user?.username ?? 'User' }}</span>
        </RouterLink>

        <Button
          class="app-header__control"
          :class="{ 'is-active': isDarkMode }"
          type="button"
          :title="themeToggleTitle"
          aria-label="Ciemny motyw"
          :aria-pressed="isDarkMode"
          text
          @click="toggleAppColorScheme"
        >
          <Sun v-if="isDarkMode" :size="18" aria-hidden="true" />
          <Moon v-else :size="18" aria-hidden="true" />
        </Button>

        <Button
          v-if="showTourButton"
          class="app-header__control"
          type="button"
          title="Pokaż tutorial"
          aria-label="Pokaż tutorial"
          text
          @click="startTour"
        >
          <CircleHelp :size="18" />
        </Button>

        <Button
          class="app-header__control app-header__logout"
          type="button"
          title="Wyloguj"
          aria-label="Wyloguj"
          text
          @click="logout"
        >
          <LogOut :size="18" />
        </Button>
      </div>
    </div>

    <Drawer v-model:visible="navigationDrawerVisible" position="left" class="app-navigation-drawer">
      <template #header>
        <div class="app-navigation-drawer__header">
          <span><Boxes :size="20" /></span>
          <div>
            <strong>Menu</strong>
            <small>Nawigacja aplikacji</small>
          </div>
        </div>
      </template>

      <nav class="app-navigation-drawer__nav" aria-label="Główna nawigacja">
        <template v-for="item in navigationItemsWithAccess" :key="item.key">
          <RouterLink
            v-if="item.isAvailable"
            class="app-navigation-drawer__item"
            :class="{ 'is-active': activeNavigationKey === item.key }"
            :to="getNavigationRoute(item)"
            @click="closeNavigationDrawer"
          >
            <component :is="item.icon" :size="19" />
            <span>{{ item.label }}</span>
          </RouterLink>
          <button
            v-else
            class="app-navigation-drawer__item is-disabled"
            type="button"
            disabled
            :title="getUnavailableNavigationTitle(item)"
          >
            <component :is="item.icon" :size="19" />
            <span>{{ item.label }}</span>
          </button>
        </template>
      </nav>

      <section class="app-navigation-drawer__section" aria-label="Opcje konta">
        <span class="app-navigation-drawer__section-title">Opcje</span>

        <div class="app-navigation-drawer__actions">
          <button
            class="app-navigation-drawer__action"
            type="button"
            @click="openNotificationsFromNavigationDrawer"
          >
            <span class="app-navigation-drawer__action-icon"><Bell :size="19" /></span>
            <span>Powiadomienia</span>
            <small v-if="unreadNotificationsCount">{{ unreadNotificationsCount }}</small>
          </button>

          <button
            v-if="showBackendHealthButton"
            class="app-navigation-drawer__action"
            type="button"
            @click="openBackendHealthFromNavigationDrawer"
          >
            <span class="app-navigation-drawer__action-icon"><RadioTower :size="19" /></span>
            <span>Status usług</span>
          </button>

          <RouterLink
            class="app-navigation-drawer__action app-navigation-drawer__account"
            :class="{ 'is-active': activeNavigationKey === 'settings' }"
            to="/ustawienia"
            @click="closeNavigationDrawer"
          >
            <AppImage
              class="app-header__avatar"
              :source="userAvatarUrl"
              :alt="`Zdjęcie profilowe: ${authStore.user?.username ?? 'Użytkownik'}`"
              :fallback-text="userInitial"
              fit="cover"
            />
            <span class="app-navigation-drawer__account-content">
              <strong>{{ authStore.user?.username ?? 'User' }}</strong>
              <small>Ustawienia konta</small>
            </span>
          </RouterLink>

          <button
            class="app-navigation-drawer__action"
            :class="{ 'is-active': isDarkMode }"
            type="button"
            :title="themeToggleTitle"
            :aria-pressed="isDarkMode"
            @click="toggleAppColorScheme"
          >
            <span class="app-navigation-drawer__action-icon" aria-hidden="true">
              <Sun v-if="isDarkMode" :size="19" />
              <Moon v-else :size="19" />
            </span>
            <span>Ciemny motyw</span>
          </button>

          <button
            v-if="showTourButton"
            class="app-navigation-drawer__action"
            type="button"
            @click="startTourFromNavigationDrawer"
          >
            <span class="app-navigation-drawer__action-icon"><CircleHelp :size="19" /></span>
            <span>Pokaż tutorial</span>
          </button>

          <button
            class="app-navigation-drawer__action app-navigation-drawer__logout"
            type="button"
            @click="logoutFromNavigationDrawer"
          >
            <span class="app-navigation-drawer__action-icon"><LogOut :size="19" /></span>
            <span>Wyloguj</span>
          </button>
        </div>
      </section>
    </Drawer>

    <Dialog
      v-model:visible="logoutSuccessVisible"
      modal
      :closable="false"
      :draggable="false"
      class="app-header__logout-dialog"
    >
      <div class="app-header__logout-success">
        <div class="app-header__logout-mark">
          <LogOut :size="26" />
        </div>
        <strong>Wylogowano pomyślnie</strong>
        <span>Za moment wrócisz do strony logowania.</span>
      </div>
    </Dialog>

    <BackendHealthDialog v-model:visible="backendHealthVisible" />
    <NotificationsDrawer
      v-model:visible="notificationsVisible"
      :notifications="notifications"
      :is-loading="notificationsLoading"
      @mark-all-as-read="markAllNotificationsAsRead"
      @open="openNotification"
    />
  </header>
</template>

<style scoped>
.app-header {
  position: sticky;
  top: 0;
  z-index: 50;
  border-bottom: 1px solid color-mix(in srgb, var(--color-neutral-500) 20%, transparent);
  background:
    linear-gradient(
      135deg,
      color-mix(in srgb, var(--app-surface) 86%, transparent),
      color-mix(in srgb, var(--app-bg) 72%, transparent)
    ),
    radial-gradient(
      circle at 10% 0%,
      color-mix(in srgb, var(--app-primary) 8%, transparent),
      transparent 28rem
    );
  box-shadow: 0 12px 34px color-mix(in srgb, var(--app-primary) 8%, transparent);
  backdrop-filter: blur(22px);
}

.app-header__inner {
  width: min(100% - 32px, 1440px);
  min-height: 82px;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 18px;
  margin: 0 auto;
  padding: 10px 0;
}

.app-header__title-group,
.app-header__actions,
.app-header__nav {
  display: flex;
  align-items: center;
}

.app-header__title-group {
  min-width: 0;
  gap: 10px;
}

.app-header__control {
  position: relative;
  width: 38px;
  height: 38px;
  display: inline-grid;
  place-items: center;
  flex: 0 0 auto;
  border: 1px solid color-mix(in srgb, var(--color-neutral-500) 24%, transparent);
  border-radius: var(--app-radius);
  background: color-mix(in srgb, var(--app-surface) 78%, transparent);
  color: var(--app-text-soft);
  transition:
    transform 0.18s ease,
    border-color 0.18s ease,
    color 0.18s ease,
    background 0.18s ease;
}

.app-header__menu-control {
  display: none;
}

.app-header__control:hover {
  transform: translateY(-1px);
  border-color: color-mix(in srgb, var(--app-primary) 28%, transparent);
  background: var(--app-primary-bg);
  color: var(--app-primary);
}

.app-header__control.is-active {
  border-color: color-mix(in srgb, var(--app-primary) 22%, transparent);
  background: var(--app-primary-bg);
  color: var(--app-primary);
}

.app-header__notification {
  display: inline-flex;
  flex: 0 0 auto;
  z-index: 1;
}

.app-header__notification :deep(.p-overlaybadge-badge) {
  top: -4px;
  right: -4px;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border: 2px solid var(--color-white);
  font-size: 0.64rem;
  font-weight: 950;
  line-height: 14px;
}

.app-header__logo {
  height: 42px;
  display: flex;
  align-items: center;
  flex: 0 0 auto;
}

.app-header__logo img {
  width: 144px;
  max-height: 42px;
  display: block;
  object-fit: contain;
}

.app-header__nav {
  position: relative;
  min-width: 0;
  flex-wrap: nowrap;
  gap: 4px;
  justify-content: center;
  overflow: visible;
  scrollbar-width: thin;
  padding: 6px 0 9px;
}

.app-header__nav-item {
  position: relative;
  min-height: 36px;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  flex: 0 0 auto;
  justify-content: center;
  min-width: 36px;
  padding: 0 7px;
  border: 1px solid transparent;
  border-radius: var(--app-radius-sm);
  background: transparent;
  color: var(--app-text-muted);
  cursor: pointer;
  font-size: 0.78rem;
  font-weight: 800;
  line-height: 1;
  text-decoration: none;
  white-space: nowrap;
  transition:
    background 0.18s ease,
    color 0.18s ease;
}

.app-header__nav-item svg {
  display: block;
  flex: 0 0 auto;
}

.app-header__nav-item:not(.is-disabled):hover {
  background: var(--app-primary-bg);
  color: var(--app-primary);
}

.app-header__nav-item.is-active {
  color: var(--app-primary);
}

.app-header__nav-item.is-active::after {
  content: '';
  position: absolute;
  right: 11px;
  bottom: -9px;
  left: 11px;
  height: 3px;
  border-radius: var(--app-radius-pill);
  background: linear-gradient(90deg, var(--color-primary-500), var(--color-primary-800));
}

.app-header__nav-item.is-disabled {
  opacity: var(--app-opacity-disabled);
  cursor: not-allowed;
}

.app-header__actions {
  justify-content: flex-end;
  gap: 8px;
}

.app-header__user {
  min-height: 38px;
  display: inline-flex;
  align-items: center;
  gap: 9px;
  padding: 4px 10px 4px 5px;
  border: 1px solid color-mix(in srgb, var(--color-neutral-500) 20%, transparent);
  border-radius: var(--app-radius);
  background: color-mix(in srgb, var(--app-surface) 72%, transparent);
  text-decoration: none;
  transition:
    border-color 0.18s ease,
    background 0.18s ease,
    transform 0.18s ease;
}

.app-header__user:hover,
.app-header__user.is-active {
  transform: translateY(-1px);
  border-color: color-mix(in srgb, var(--app-primary) 24%, transparent);
  background: var(--app-primary-bg);
}

.app-header__avatar {
  width: 28px;
  height: 28px;
  overflow: hidden;
  border-radius: var(--app-radius-sm);
  --app-image-fallback-background: transparent;
  --app-image-fallback-color: var(--app-text-soft);
  font-size: 0.78rem;
  font-weight: 900;
  line-height: 1;
  object-fit: cover;
}

.app-header__username {
  max-width: 120px;
  overflow: hidden;
  color: var(--app-text-soft);
  font-size: 0.82rem;
  font-weight: 800;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.app-header__logout:hover {
  border-color: color-mix(in srgb, var(--app-danger) 24%, transparent);
  background: var(--app-danger-bg);
  color: var(--app-danger);
}

.app-header__logout-success {
  width: min(320px, 76vw);
  display: grid;
  justify-items: center;
  gap: 10px;
  padding: 8px 4px 12px;
  text-align: center;
}

.app-header__logout-mark {
  width: 58px;
  height: 58px;
  display: grid;
  place-items: center;
  border-radius: var(--app-radius-lg);
  background: var(--app-primary-bg);
  color: var(--app-primary);
}

.app-header__logout-success strong {
  color: var(--app-text);
  font-size: 1.1rem;
  font-weight: 950;
}

.app-header__logout-success span {
  color: var(--app-text-muted);
  font-size: 0.9rem;
  font-weight: 650;
}

:global(.app-navigation-drawer) {
  width: min(340px, 100vw) !important;
  max-width: 100vw !important;
}

.app-navigation-drawer__header {
  display: flex;
  align-items: center;
  gap: 11px;
}

.app-navigation-drawer__header > span {
  width: 40px;
  height: 40px;
  display: grid;
  place-items: center;
  border-radius: var(--app-radius-md);
  background: var(--app-primary);
  color: var(--app-on-primary);
}

.app-navigation-drawer__header strong,
.app-navigation-drawer__header small {
  display: block;
}

.app-navigation-drawer__header strong {
  color: var(--app-text);
  font-size: 1rem;
  font-weight: 950;
}

.app-navigation-drawer__header small {
  margin-top: 3px;
  color: var(--app-text-muted);
  font-size: 0.78rem;
  font-weight: 650;
}

.app-navigation-drawer__nav {
  display: grid;
  gap: 6px;
}

.app-navigation-drawer__item {
  min-height: 46px;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 13px;
  border: 1px solid transparent;
  border-radius: var(--app-radius-md);
  background: transparent;
  color: var(--app-text-soft);
  cursor: pointer;
  font-size: 0.88rem;
  font-weight: 800;
  text-align: left;
  text-decoration: none;
  transition:
    background 0.18s ease,
    border-color 0.18s ease,
    color 0.18s ease;
}

.app-navigation-drawer__item:not(.is-disabled):hover,
.app-navigation-drawer__item.is-active {
  border-color: color-mix(in srgb, var(--app-primary) 14%, transparent);
  background: var(--app-primary-bg);
  color: var(--app-primary);
}

.app-navigation-drawer__item.is-disabled {
  opacity: var(--app-opacity-disabled);
  cursor: not-allowed;
}

.app-navigation-drawer__section {
  display: none;
  margin-top: 20px;
  padding-top: 18px;
  border-top: 1px solid color-mix(in srgb, var(--color-neutral-500) 18%, transparent);
}

.app-navigation-drawer__section-title {
  display: block;
  margin: 0 0 8px 13px;
  color: var(--app-text-muted);
  font-size: 0.68rem;
  font-weight: 850;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.app-navigation-drawer__actions {
  display: grid;
  gap: 6px;
}

.app-navigation-drawer__action {
  min-height: 46px;
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 0 13px;
  border: 1px solid transparent;
  border-radius: var(--app-radius-md);
  background: transparent;
  color: var(--app-text-soft);
  cursor: pointer;
  font: inherit;
  font-size: 0.88rem;
  font-weight: 800;
  text-align: left;
  text-decoration: none;
  transition:
    background 0.18s ease,
    border-color 0.18s ease,
    color 0.18s ease;
}

.app-navigation-drawer__action:hover,
.app-navigation-drawer__action.is-active {
  border-color: color-mix(in srgb, var(--app-primary) 14%, transparent);
  background: var(--app-primary-bg);
  color: var(--app-primary);
}

.app-navigation-drawer__action-icon {
  width: 28px;
  display: grid;
  place-items: center;
  flex: 0 0 auto;
}

.app-navigation-drawer__action > small {
  min-width: 22px;
  margin-left: auto;
  padding: 3px 6px;
  border-radius: var(--app-radius-pill);
  background: var(--color-danger-500);
  color: var(--color-white);
  font-size: 0.66rem;
  font-weight: 900;
  line-height: 1;
  text-align: center;
}

.app-navigation-drawer__account-content {
  min-width: 0;
  display: grid;
  gap: 2px;
}

.app-navigation-drawer__account-content strong,
.app-navigation-drawer__account-content small {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.app-navigation-drawer__account-content small {
  color: var(--app-text-muted);
  font-size: 0.7rem;
  font-weight: 650;
}

.app-navigation-drawer__logout {
  margin-top: 6px;
  color: var(--app-danger);
}

.app-navigation-drawer__logout:hover {
  border-color: color-mix(in srgb, var(--app-danger) 20%, transparent);
  background: var(--app-danger-bg);
  color: var(--app-danger);
}

@media (max-width: 1360px) {
  .app-header__inner {
    padding: 12px 0;
  }

  .app-header__nav-item span {
    display: none;
  }
}

@media (max-width: 960px) {
  .app-header__inner {
    width: min(100% - 20px, 1440px);
    min-height: 64px;
    grid-template-columns: 1fr;
    gap: 12px;
    padding: 8px 0;
  }

  .app-header__menu-control {
    display: inline-grid;
    margin-left: auto;
  }

  .app-header__nav,
  .app-header__actions {
    display: none;
  }

  .app-navigation-drawer__section {
    display: block;
  }
}
</style>
