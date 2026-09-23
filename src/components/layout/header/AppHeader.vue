<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink, useRoute, useRouter, type RouteLocationRaw } from 'vue-router'
import {
  Archive,
  ArrowLeft,
  Bell,
  Boxes,
  CalendarDays,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  PackageSearch,
  RadioTower,
  Warehouse,
  Zap,
  type LucideIcon,
} from '@lucide/vue'
import Avatar from 'primevue/avatar'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import OverlayBadge from 'primevue/overlaybadge'
import { useToast } from 'primevue/usetoast'

import { accessLevels, hasRequiredAccessLevel } from '@/constants/accessLevels'
import { type DepartmentSlug } from '@/constants/departments'
import type { AppNavigationKey } from '@/router/routeMeta.types'
import { useAuthStore } from '@/stores/auth.store'
import { notificationsApiClient } from '@/api/notifications/NotificationsApiClient'
import { useSocketEvent } from '@/composables/socket/useSocketEvent'
import type { Notification } from '@/types/notifications/responses/notifications.response.types'
import { resolveBackendAssetUrl } from '@/utils/resolveBackendAssetUrl'
import BackendHealthDialog from './BackendHealthDialog.vue'
import NotificationsDrawer from './NotificationsDrawer.vue'

type NavigationItem = {
  key: AppNavigationKey
  label: string
  icon: LucideIcon
  to?: RouteLocationRaw
  departmentRouteName?: 'orders-menu' | 'orders-archive' | 'shortages'
  disabled?: boolean
}

type DepartmentNavigationOption = {
  slug: DepartmentSlug
  name: string
  shortcut: string
}

const route = useRoute()
const router = useRouter()
const toast = useToast()
const authStore = useAuthStore()
const logoutSuccessVisible = ref(false)
const backendHealthVisible = ref(false)
const notificationsVisible = ref(false)
const notifications = ref<Notification[]>([])
const notificationsLoading = ref(false)
let logoutRedirectTimeout: ReturnType<typeof window.setTimeout> | undefined
const unreadNotificationsCount = computed(() => notifications.value.length)

const navigationItems = computed<NavigationItem[]>(() => [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, to: '/' },
  { key: 'orders', label: 'Zamówienia', icon: ClipboardList, departmentRouteName: 'orders-menu' },
  { key: 'shortages', label: 'Braki', icon: PackageSearch, departmentRouteName: 'shortages' },
  { key: 'schedule', label: 'Grafik', icon: CalendarDays, to: '/grafik' },
  { key: 'archive', label: 'Archiwum', icon: Archive, departmentRouteName: 'orders-archive' },
  { key: 'laser', label: 'Laser', icon: Zap, to: '/laser' },
  { key: 'warehouse', label: 'Magazyn', icon: Warehouse, to: '/magazyn/zamowienia' },
])

const departmentNavigationOptions = computed<DepartmentNavigationOption[]>(() => {
  const user = authStore.user
  if (!user) return []

  const departmentMap = new Map<DepartmentSlug, DepartmentNavigationOption>()

  user.access.departments.forEach((access) => {
    if (!hasRequiredAccessLevel(access.accessLevel, accessLevels.read)) return

    departmentMap.set(access.departmentSlug, {
      slug: access.departmentSlug,
      name: access.departmentName,
      shortcut: access.departmentName.charAt(0).toLocaleUpperCase('pl-PL'),
    })
  })

  return [...departmentMap.values()].sort((left, right) => left.name.localeCompare(right.name, 'pl'))
})

const activeNavigationKey = computed(() => route.meta.navigationKey)
const enabledNavigationItems = computed(() =>
  navigationItems.value.filter(
    (navigationItem) =>
      (navigationItem.to || navigationItem.departmentRouteName) && !navigationItem.disabled,
  ),
)
const disabledNavigationItems = computed(() =>
  navigationItems.value.filter((navigationItem) => navigationItem.disabled),
)
const pageSubtitle = computed(() => route.meta.pageSubtitle ?? 'System zarządzania produkcją')
const pageTitle = computed(() => route.meta.pageTitle ?? 'Monday')
const showBackButton = computed(() => route.meta.showBack !== false && route.name !== 'home')
const userAvatarUrl = computed(() => resolveBackendAssetUrl(authStore.user?.avatar))
const userInitial = computed(() => authStore.user?.username.charAt(0).toUpperCase() ?? '?')

onBeforeUnmount(() => {
  if (logoutRedirectTimeout) {
    window.clearTimeout(logoutRedirectTimeout)
  }
})

onMounted(() => {
  void loadUnreadNotifications()
})

useSocketEvent('notification_created', () => {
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

function getDepartmentRoute(
  item: NavigationItem,
  departmentSlug: DepartmentSlug,
): RouteLocationRaw {
  return {
    name: item.departmentRouteName,
    params: { department: departmentSlug },
  }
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

        <div class="app-header__brand" aria-hidden="true">
          <Boxes :size="22" />
        </div>

        <div class="app-header__title">
          <strong>{{ pageTitle }}</strong>
          <span>{{ pageSubtitle }}</span>
        </div>
      </div>

      <nav class="app-header__nav" aria-label="Główna nawigacja">
        <template v-for="item in enabledNavigationItems" :key="item.key">
          <div v-if="item.departmentRouteName" class="app-header__nav-menu">
            <button
              class="app-header__nav-item"
              :class="{ 'is-active': activeNavigationKey === item.key }"
              type="button"
              :title="item.label"
              aria-haspopup="true"
            >
              <component :is="item.icon" :size="16" />
              <span>{{ item.label }}</span>
            </button>

            <div class="app-header__nav-dropdown" role="menu">
              <RouterLink
                v-for="department in departmentNavigationOptions"
                :key="department.slug"
                class="app-header__nav-department"
                :class="{
                  'is-active':
                    activeNavigationKey === item.key && route.params.department === department.slug,
                }"
                :to="getDepartmentRoute(item, department.slug)"
                role="menuitem"
              >
                <strong>{{ department.shortcut }}</strong>
                <span>{{ department.name }}</span>
              </RouterLink>
            </div>
          </div>

          <RouterLink
            v-else
            v-slot="{ href, navigate }"
            :to="item.to as RouteLocationRaw"
            custom
          >
            <a
              :href="href"
              class="app-header__nav-item"
              :class="{ 'is-active': activeNavigationKey === item.key }"
              :title="item.label"
              @click="navigate"
            >
              <component :is="item.icon" :size="16" />
              <span>{{ item.label }}</span>
            </a>
          </RouterLink>
        </template>

        <button
          v-for="item in disabledNavigationItems"
          :key="item.key"
          class="app-header__nav-item is-disabled"
          :class="{ 'is-active': activeNavigationKey === item.key }"
          type="button"
          disabled
          title="Widok w przygotowaniu"
        >
          <component :is="item.icon" :size="16" />
          <span>{{ item.label }}</span>
        </button>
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
          <Avatar
            class="app-header__avatar"
            :image="userAvatarUrl"
            :label="userAvatarUrl ? undefined : userInitial"
            shape="square"
          />
          <span class="app-header__username">{{ authStore.user?.username ?? 'User' }}</span>
        </RouterLink>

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
  border-bottom: 1px solid rgba(126, 131, 153, 0.2);
  background:
    linear-gradient(135deg, rgba(255, 255, 255, 0.86), rgba(247, 248, 251, 0.72)),
    radial-gradient(circle at 10% 0%, rgba(18, 31, 104, 0.08), transparent 28rem);
  box-shadow: 0 12px 34px rgba(18, 31, 104, 0.08);
  backdrop-filter: blur(22px);
}

.app-header__inner {
  width: min(100% - 32px, 1440px);
  min-height: 82px;
  display: grid;
  grid-template-columns: minmax(230px, 0.8fr) minmax(0, 1.7fr) auto;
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
  border: 1px solid rgba(126, 131, 153, 0.24);
  border-radius: var(--app-radius);
  background: rgba(255, 255, 255, 0.78);
  color: var(--app-text-soft);
  transition:
    transform 0.18s ease,
    border-color 0.18s ease,
    color 0.18s ease,
    background 0.18s ease;
}

.app-header__control:hover {
  transform: translateY(-1px);
  border-color: rgba(18, 31, 104, 0.28);
  background: var(--color-primary-50);
  color: var(--app-primary);
}

.app-header__control.is-active {
  border-color: rgba(18, 31, 104, 0.22);
  background: var(--color-primary-50);
  color: var(--app-primary);
}

.app-header__notification {
  display: inline-flex;
  flex: 0 0 auto;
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

.app-header__brand {
  width: 42px;
  height: 42px;
  display: inline-grid;
  place-items: center;
  flex: 0 0 auto;
  border-radius: var(--app-radius);
  background: var(--app-primary);
  color: var(--color-white);
  box-shadow: 0 14px 30px rgba(18, 31, 104, 0.22);
}

.app-header__title {
  min-width: 0;
  display: grid;
  gap: 3px;
}

.app-header__title strong {
  overflow: hidden;
  color: var(--app-text);
  font-size: 1rem;
  font-weight: 900;
  line-height: 1.15;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.app-header__title span {
  overflow: hidden;
  color: var(--app-text-muted);
  font-size: 0.78rem;
  font-weight: 650;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.app-header__nav {
  position: relative;
  min-width: 0;
  flex-wrap: nowrap;
  gap: 7px;
  justify-content: center;
  overflow: visible;
  scrollbar-width: thin;
  padding: 8px;
  border: 1px solid rgba(126, 131, 153, 0.16);
  border-radius: var(--app-radius);
  background: rgba(255, 255, 255, 0.52);
}

.app-header__nav-menu {
  position: relative;
  display: inline-flex;
  flex: 0 0 auto;
  padding-bottom: 12px;
  margin-bottom: -12px;
}

.app-header__nav-menu::after {
  content: '';
  position: absolute;
  top: 100%;
  left: -10px;
  right: -10px;
  height: 14px;
}

.app-header__nav-item {
  min-height: 36px;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  flex: 0 0 auto;
  justify-content: center;
  min-width: 36px;
  padding: 0 9px;
  border: 1px solid transparent;
  border-radius: var(--app-radius);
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
    border-color 0.18s ease,
    color 0.18s ease;
}

.app-header__nav-item svg {
  display: block;
  flex: 0 0 auto;
}

.app-header__nav-item:not(.is-disabled):hover {
  background: var(--color-primary-50);
  color: var(--app-primary);
}

.app-header__nav-item.is-active {
  border-color: rgba(18, 31, 104, 0.22);
  background: var(--color-primary-50);
  color: var(--app-primary);
  box-shadow: inset 0 0 0 1px rgba(18, 31, 104, 0.08);
}

.app-header__nav-item.is-disabled {
  opacity: 0.44;
  cursor: not-allowed;
}

.app-header__nav-dropdown {
  position: absolute;
  top: calc(100% + 2px);
  left: 50%;
  z-index: 80;
  min-width: 210px;
  display: grid;
  gap: 4px;
  padding: 7px;
  border: 1px solid rgba(126, 131, 153, 0.22);
  border-radius: var(--app-radius);
  background: rgba(255, 255, 255, 0.98);
  box-shadow: 0 18px 40px rgba(18, 31, 104, 0.16);
  opacity: 0;
  pointer-events: none;
  transform: translate(-50%, -4px);
  transition:
    opacity 0.16s ease,
    transform 0.16s ease;
}

.app-header__nav-menu:hover .app-header__nav-dropdown,
.app-header__nav-menu:focus-within .app-header__nav-dropdown {
  opacity: 1;
  pointer-events: auto;
  transform: translate(-50%, 0);
}

.app-header__nav-department {
  min-height: 38px;
  display: grid;
  grid-template-columns: 30px minmax(0, 1fr);
  align-items: center;
  gap: 8px;
  padding: 5px 8px 5px 5px;
  border: 1px solid transparent;
  border-radius: 7px;
  color: var(--app-text-soft);
  font-size: 0.82rem;
  font-weight: 850;
  text-decoration: none;
  white-space: nowrap;
}

.app-header__nav-department:hover,
.app-header__nav-department.is-active {
  border-color: rgba(18, 31, 104, 0.18);
  background: var(--color-primary-50);
  color: var(--app-primary);
}

.app-header__nav-department strong {
  width: 30px;
  height: 28px;
  display: grid;
  place-items: center;
  border-radius: 6px;
  background: var(--color-neutral-100);
  color: var(--app-primary);
  font-size: 0.75rem;
  font-weight: 950;
}

.app-header__nav-department span {
  overflow: hidden;
  text-overflow: ellipsis;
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
  border: 1px solid rgba(126, 131, 153, 0.2);
  border-radius: var(--app-radius);
  background: rgba(255, 255, 255, 0.72);
  text-decoration: none;
  transition:
    border-color 0.18s ease,
    background 0.18s ease,
    transform 0.18s ease;
}

.app-header__user:hover,
.app-header__user.is-active {
  transform: translateY(-1px);
  border-color: rgba(18, 31, 104, 0.24);
  background: var(--color-primary-50);
}

.app-header__avatar {
  width: 28px;
  height: 28px;
  overflow: hidden;
  border-radius: 7px;
  background: linear-gradient(135deg, var(--app-primary), var(--color-danger-500));
  color: var(--color-white);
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
  border-color: rgba(237, 28, 36, 0.24);
  background: var(--color-danger-50);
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
  border-radius: 12px;
  background: var(--color-primary-50);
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

@media (max-width: 1120px) {
  .app-header__inner {
    grid-template-columns: minmax(210px, 0.7fr) minmax(0, 1.6fr) auto;
    padding: 12px 0;
  }

  .app-header__nav {
    justify-content: center;
  }

  .app-header__nav-item span {
    display: none;
  }
}

@media (max-width: 720px) {
  .app-header__inner {
    width: min(100% - 20px, 1440px);
    grid-template-columns: 1fr;
  }

  .app-header__actions {
    flex-wrap: wrap;
    justify-content: space-between;
  }

  .app-header__nav {
    grid-row: 2;
    justify-content: flex-start;
    flex-wrap: wrap;
  }

  .app-header__nav-item {
    flex: 0 0 auto;
  }
}

@media (max-width: 420px) {
  .app-header__title span,
  .app-header__username {
    display: none;
  }
}
</style>
