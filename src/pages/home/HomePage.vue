<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import {
  Archive,
  BellRing,
  Boxes,
  CalendarDays,
  Factory,
  ListTodo,
  Layers3,
  PackageOpen,
  RadioTower,
  ShieldCheck,
  Sparkles,
  Truck,
  type LucideIcon,
} from '@lucide/vue'
import HomeWeatherTile from './components/HomeWeatherTile.vue'
import HomeOverview from './components/HomeOverview.vue'
import {
  administrationAccess,
  announcementsAccess,
  dashboardAccess,
  driversAccess,
  materialsAccess,
  ordersAccess,
  todoListAccess,
  shortagesAccess,
  warehouseAccess,
} from '@/constants/access'
import { departmentsApiClient } from '@/api/departments/DepartmentsApiClient'
import type { AccessRequirement } from '@/composables/auth/useRequireAccess'
import { useRequireAccess } from '@/composables/auth/useRequireAccess'
import { useAuthStore } from '@/stores/auth.store'
import type { DepartmentResponse } from '@/types/departments/responses/departments.response.types'

type HomeTile = {
  key: string
  title: string
  description: string
  accent?: 'blue' | 'red' | 'steel'
  icon: LucideIcon
  href: string
  isSpaRoute?: boolean
  departmentSlug?: string
  color?: string | null
  access?: AccessRequirement
}

const authStore = useAuthStore()
const { canAccess } = useRequireAccess()

const departments = ref<DepartmentResponse[]>([])
const productionTiles = computed<HomeTile[]>(() =>
  departments.value.map((department) => ({
    key: department.slug,
    title: department.name,
    description: `Zamówienia i braki działu ${department.name}.`,
    icon: Factory,
    href: `/dzialy/${department.slug}/zamowienia`,
    isSpaRoute: true,
    departmentSlug: department.slug,
    color: department.color,
    access: dashboardAccess.department,
  })),
)

const systemTiles: HomeTile[] = [
  {
    key: 'schedule',
    title: 'Grafik',
    description: 'Plan pracy i harmonogram działów produkcyjnych.',
    accent: 'blue',
    icon: CalendarDays,
    href: '/grafik',
    isSpaRoute: true,
  },
  {
    key: 'announcements',
    title: 'Ogłoszenia',
    description: 'Tablica komunikatów i informacji systemowych.',
    accent: 'red',
    icon: BellRing,
    href: '/ogloszenia',
    isSpaRoute: true,
    access: announcementsAccess.page,
  },
  {
    key: 'warehouse',
    title: 'Magazyn',
    description: 'Zamówienia magazynowe, paczki i palety.',
    accent: 'steel',
    icon: PackageOpen,
    href: '/magazyn/zamowienia',
    access: warehouseAccess.page,
    isSpaRoute: true,
  },
  {
    key: 'archive',
    title: 'Archiwum',
    description: 'Archiwalne zamówienia magazynowe i braki.',
    accent: 'steel',
    icon: Archive,
    href: '/archiwum',
    access: warehouseAccess.archive,
    isSpaRoute: true,
  },
  {
    key: 'transports',
    title: 'Transporty',
    description: 'Zleć przewóz kierowcy i sprawdź aktywne zlecenia.',
    accent: 'blue',
    icon: Truck,
    href: '/transporty',
    access: driversAccess.read,
    isSpaRoute: true,
  },
  {
    key: 'materials',
    title: 'Materiały',
    description: 'Rejestr wałków materiału dostępnych dla laserów.',
    accent: 'steel',
    icon: Layers3,
    href: '/materialy',
    access: materialsAccess.page,
    isSpaRoute: true,
  },
  {
    key: 'todo-list',
    title: 'Lista zadań',
    description: 'Zadania do zrobienia i przypisane osoby.',
    accent: 'steel',
    icon: ListTodo,
    href: '/lista-zadan',
    isSpaRoute: true,
    access: todoListAccess.page,
  },
  {
    key: 'admin',
    title: 'Zarządzanie',
    description: 'Użytkownicy, uprawnienia i konfiguracja.',
    accent: 'red',
    icon: ShieldCheck,
    href: '/admin',
    isSpaRoute: true,
    access: administrationAccess.page,
  },
]

const userName = computed(() => authStore.user?.username ?? 'Użytkowniku')
const welcomeMessage = computed(() =>
  authStore.user?.role?.slug === 'administrator'
    ? 'Ty masz tu pełną władze, ale z wielkim uprawnieniem przychodzi wielka odpowiedzialność.'
    : 'Wybierz obszar pracy i przejdź od razu tam, gdzie dzieje się produkcja.',
)
const visibleProductionTiles = computed(() =>
  productionTiles.value.map((tile) => ({
    ...tile,
    isAvailable: canOpenTile(tile),
    href: getTileHref(tile),
  })),
)
const visibleSystemTiles = computed(() =>
  systemTiles.map((tile) => ({
    ...tile,
    isAvailable: canOpenTile(tile),
    href: getTileHref(tile),
  })),
)

onMounted(() => {
  void loadDepartments()
})

async function loadDepartments(): Promise<void> {
  try {
    departments.value = await departmentsApiClient.getDepartments(true)
  } catch {
    departments.value = []
  }
}

function canOpenTile(tile: HomeTile): boolean {
  if (!authStore.user) {
    return false
  }

  const { access } = tile

  if (!access) {
    return true
  }

  if (tile.departmentSlug) {
    return authStore.hasDepartmentAccess(tile.departmentSlug) && canAccess(access)
  }

  return canAccess(access)
}

function getTileHref(tile: HomeTile): string {
  if (!tile.departmentSlug || !authStore.user) {
    return tile.href
  }

  if (canAccess(ordersAccess.menu)) {
    return tile.href
  }

  if (canAccess(shortagesAccess.page)) {
    return `/dzialy/${tile.departmentSlug}/braki`
  }

  return tile.href
}

function getTileComponent(tile: HomeTile & { isAvailable: boolean }) {
  return tile.isSpaRoute && tile.isAvailable ? RouterLink : 'a'
}

function getTileNavigationProps(tile: HomeTile & { isAvailable: boolean }) {
  if (!tile.isAvailable) {
    return {}
  }

  return tile.isSpaRoute ? { to: tile.href } : { href: tile.href }
}
</script>

<template>
  <main class="home-page">
    <section class="home-page__hero">
      <div class="home-page__hero-copy">
        <h1>Witaj, {{ userName }}.</h1>
        <p>{{ welcomeMessage }}</p>
      </div>

      <div class="home-page__summary">
        <HomeWeatherTile />
        <div class="home-page__status">
          <RadioTower :size="18" aria-hidden="true" />
          <span>Status</span>
          <strong>Online</strong>
        </div>
      </div>
    </section>

    <HomeOverview />

    <section class="home-page__workbench">
      <div class="home-page__section-head">
        <div>
          <Sparkles :size="18" />
          <span>Produkcja</span>
        </div>
        <p>Najkrótsza droga do działów i ich operacyjnych widoków.</p>
      </div>

      <div class="home-page__tiles home-page__tiles--production">
        <component
          :is="getTileComponent(tile)"
          v-for="tile in visibleProductionTiles"
          :key="tile.key"
          v-bind="getTileNavigationProps(tile)"
          class="home-page__tile"
          :class="[
            tile.accent ? `is-${tile.accent}` : 'is-department',
            { 'is-disabled': !tile.isAvailable },
          ]"
          :style="tile.color ? { '--department-color': tile.color } : undefined"
          :aria-disabled="!tile.isAvailable"
        >
          <span class="home-page__tile-icon">
            <component :is="tile.icon" :size="26" />
          </span>
          <span class="home-page__tile-copy">
            <strong>{{ tile.title }}</strong>
            <small>{{ tile.description }}</small>
          </span>
          <span class="home-page__tile-action">{{
            tile.isAvailable ? 'Otwórz' : 'Brak dostępu'
          }}</span>
        </component>
      </div>
    </section>

    <section class="home-page__workbench">
      <div class="home-page__section-head">
        <div>
          <Boxes :size="18" />
          <span>System</span>
        </div>
        <p>Moduły wspólne dla organizacji, administracji i magazynu.</p>
      </div>

      <div class="home-page__tiles">
        <component
          :is="getTileComponent(tile)"
          v-for="tile in visibleSystemTiles"
          :key="tile.key"
          v-bind="getTileNavigationProps(tile)"
          class="home-page__tile"
          :class="[`is-${tile.accent}`, { 'is-disabled': !tile.isAvailable }]"
          :aria-disabled="!tile.isAvailable"
        >
          <span class="home-page__tile-icon">
            <component :is="tile.icon" :size="24" />
          </span>
          <span class="home-page__tile-copy">
            <strong>{{ tile.title }}</strong>
            <small>{{ tile.description }}</small>
          </span>
          <span class="home-page__tile-action">{{
            tile.isAvailable ? 'Otwórz' : 'Zamknięte'
          }}</span>
        </component>
      </div>
    </section>
  </main>
</template>

<style scoped>
.home-page {
  display: grid;
  gap: 22px;
}

.home-page__hero {
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(300px, 1fr);
  overflow: hidden;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-lg);
  background: var(--app-surface);
  box-shadow: var(--app-shadow-md);
}

.home-page__hero-copy {
  display: grid;
  align-content: center;
  gap: 16px;
  padding: clamp(24px, 5vw, 64px);
  background:
    radial-gradient(ellipse at top right, var(--color-primary-700), transparent 72%),
    linear-gradient(135deg, var(--color-primary-950), var(--color-primary-900));
  color: var(--color-white);
}

.home-page__hero h1 {
  margin: 0;
  font-size: clamp(2rem, 5vw, 4.25rem);
  font-weight: 900;
  line-height: 1.05;
  overflow-wrap: anywhere;
}

.home-page__hero p {
  max-width: 46ch;
  margin: 0;
  color: var(--color-primary-100);
  font-size: 1rem;
  line-height: 1.65;
}

.home-page__summary {
  display: grid;
  align-content: start;
  gap: 16px;
  min-width: 0;
  padding: clamp(16px, 2.5vw, 28px);
}

.home-page__status {
  display: flex;
  align-items: center;
  gap: 10px;
  padding-top: 14px;
  border-top: 1px solid var(--app-border);
  color: var(--app-text-muted);
  font-size: 0.9rem;
}

.home-page__status strong {
  margin-inline-start: auto;
  padding: 4px 10px;
  border-radius: var(--app-radius-pill);
  background: var(--app-success-bg);
  color: var(--app-success-strong);
}

.home-page__workbench {
  display: grid;
  gap: 14px;
}

.home-page__section-head {
  display: flex;
  align-items: end;
  justify-content: space-between;
  gap: 20px;
}

.home-page__section-head div {
  display: flex;
  align-items: center;
  gap: 9px;
  color: var(--app-text);
  font-size: 1.05rem;
  font-weight: 950;
}

.home-page__section-head p {
  max-width: 520px;
  margin: 0;
  color: var(--app-text-muted);
  font-size: 0.9rem;
  font-weight: 650;
  text-align: right;
}

.home-page__tiles {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
}

.home-page__tiles--production {
  grid-template-columns: repeat(5, minmax(0, 1fr));
}

.home-page__tile {
  min-height: 210px;
  display: grid;
  align-content: space-between;
  gap: 22px;
  overflow: hidden;
  padding: 20px;
  border: 1px solid color-mix(in srgb, var(--color-neutral-500) 18%, transparent);
  border-radius: var(--app-radius-md);
  background: var(--app-surface);
  color: var(--app-text);
  text-decoration: none;
  box-shadow: var(--app-shadow-md);
  transition:
    transform 0.18s ease,
    border-color 0.18s ease,
    box-shadow 0.18s ease;
}

.home-page__tile:hover {
  transform: translateY(-4px);
  border-color: color-mix(in srgb, var(--color-primary-900) 20%, transparent);
  box-shadow: var(--app-shadow-lg);
}

.home-page__tile-icon {
  width: 54px;
  height: 54px;
  display: grid;
  place-items: center;
  border-radius: var(--app-radius-md);
}

.home-page__tile.is-blue .home-page__tile-icon {
  background: var(--app-primary-bg);
  color: var(--app-primary);
}

.home-page__tile.is-red .home-page__tile-icon {
  background: var(--app-danger-bg);
  color: var(--app-danger);
}

.home-page__tile.is-steel .home-page__tile-icon {
  background: var(--app-surface-muted);
  color: var(--app-text-soft);
}

.home-page__tile.is-department .home-page__tile-icon {
  background: color-mix(
    in srgb,
    var(--department-color, var(--app-default-entity-color)) 14%,
    var(--color-white)
  );
  color: var(--department-color, var(--app-default-entity-color));
}

.home-page__tile-copy {
  display: grid;
  gap: 8px;
}

.home-page__tile-copy strong {
  font-size: 1.18rem;
  font-weight: 950;
  line-height: 1.1;
}

.home-page__tile-copy small {
  color: var(--app-text-muted);
  font-size: 0.88rem;
  font-weight: 650;
  line-height: 1.55;
}

.home-page__tile-action {
  width: max-content;
  padding: 8px 10px;
  border-radius: var(--app-radius-md);
  background: var(--app-primary-bg);
  color: var(--app-primary);
  font-size: 0.78rem;
  font-weight: 900;
}

.home-page__tile.is-disabled {
  pointer-events: none;
  opacity: var(--app-opacity-subtle);
  filter: grayscale(0.55);
}

@media (max-width: 1180px) {
  .home-page__tiles,
  .home-page__tiles--production {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 760px) {
  .home-page__hero {
    grid-template-columns: minmax(0, 1fr);
  }

  .home-page__section-head {
    align-items: flex-start;
    flex-direction: column;
  }

  .home-page__section-head p {
    text-align: left;
  }
}

@media (max-width: 540px) {
  .home-page__tiles,
  .home-page__tiles--production {
    grid-template-columns: 1fr;
  }
}
</style>
