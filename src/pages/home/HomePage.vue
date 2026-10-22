<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import {
  Archive,
  BellRing,
  Boxes,
  CalendarDays,
  CarFront,
  FolderKanban,
  Gauge,
  Hammer,
  Layers3,
  PackageOpen,
  RadioTower,
  ShieldCheck,
  Sparkles,
  Wrench,
  Zap,
  type LucideIcon,
} from '@lucide/vue'
import Tag from 'primevue/tag'

import {
  administrationAccess,
  announcementsAccess,
  dashboardAccess,
  lasersAccess,
  materialsAccess,
  ordersAccess,
  projectsAccess,
  shortagesAccess,
  warehouseAccess,
} from '@/constants/access'
import { departments, type DepartmentSlug } from '@/constants/departments'
import type { AccessRequirement } from '@/composables/auth/useRequireAccess'
import { useRequireAccess } from '@/composables/auth/useRequireAccess'
import { useAuthStore } from '@/stores/auth.store'

type HomeTile = {
  key: string
  title: string
  description: string
  accent: 'blue' | 'red' | 'steel'
  icon: LucideIcon
  href: string
  isSpaRoute?: boolean
  departmentSlug?: DepartmentSlug
  departmentShortcut?: string
  access?: AccessRequirement
}

const authStore = useAuthStore()
const { canAccess } = useRequireAccess()

const productionTiles: HomeTile[] = [
  {
    key: 'progi',
    title: 'Progi',
    description: 'Zamówienia i braki działu progów.',
    accent: 'blue',
    icon: CarFront,
    href: '/dzialy/progi/zamowienia',
    isSpaRoute: true,
    departmentSlug: departments.progi,
    departmentShortcut: 'P',
    access: dashboardAccess.department,
  },
  {
    key: 'blotniki',
    title: 'Błotniki',
    description: 'Produkcja, hurt i niedobory błotników.',
    accent: 'steel',
    icon: Wrench,
    href: '/dzialy/blotniki/zamowienia',
    isSpaRoute: true,
    departmentSlug: departments.blotniki,
    departmentShortcut: 'B',
    access: dashboardAccess.department,
  },
  {
    key: 'ss',
    title: 'SS',
    description: 'Widok zamówień i braków działu SS.',
    accent: 'red',
    icon: Gauge,
    href: '/dzialy/ss/zamowienia',
    isSpaRoute: true,
    departmentSlug: departments.ss,
    departmentShortcut: 'S',
    access: dashboardAccess.department,
  },
  {
    key: 'opaski',
    title: 'Opaski',
    description: 'Obsługa zamówień oraz braków opasek.',
    accent: 'blue',
    icon: Hammer,
    href: '/dzialy/opaski/zamowienia',
    isSpaRoute: true,
    departmentSlug: departments.opaski,
    departmentShortcut: 'O',
    access: dashboardAccess.department,
  },
]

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
    key: 'laser',
    title: 'Laser',
    description: 'Agregacja zamówień oraz kolejka laserów.',
    accent: 'blue',
    icon: Zap,
    href: '/laser',
    access: lasersAccess.page,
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
    key: 'projects',
    title: 'Projekty',
    description: 'Zadania, wdrożenia i zgłoszenia użytkownika.',
    accent: 'steel',
    icon: FolderKanban,
    href: '/projekty',
    isSpaRoute: true,
    access: projectsAccess.page,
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
const visibleProductionTiles = computed(() =>
  productionTiles.map((tile) => ({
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

function canOpenTile(tile: HomeTile): boolean {
  if (!authStore.user) {
    return false
  }

  const { access } = tile

  if (!access) {
    return false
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
        <Tag class="home-page__tag" value="Centrum operacyjne" />
        <h1>Witaj, {{ userName }}.</h1>
        <p>Wybierz obszar pracy i przejdź od razu tam, gdzie dzieje się produkcja.</p>
      </div>

      <div class="home-page__summary" aria-label="Podsumowanie konta">
        <div>
          <RadioTower :size="20" />
          <span>Status</span>
          <strong>Online</strong>
        </div>
      </div>
    </section>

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
          :class="[`is-${tile.accent}`, { 'is-disabled': !tile.isAvailable }]"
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
  min-height: 320px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(300px, 420px);
  align-items: end;
  gap: 26px;
  overflow: hidden;
  padding: clamp(28px, 5vw, 54px);
  border: 1px solid rgba(18, 31, 104, 0.12);
  border-radius: 10px;
  background:
    linear-gradient(
      115deg,
      rgba(18, 31, 104, 0.96),
      rgba(18, 31, 104, 0.78) 48%,
      rgba(237, 28, 36, 0.86)
    ),
    radial-gradient(circle at 82% 20%, rgba(255, 255, 255, 0.32), transparent 22rem);
  color: var(--color-white);
  box-shadow: 0 26px 64px rgba(18, 31, 104, 0.2);
}

.home-page__hero-copy {
  max-width: 780px;
}

.home-page__tag {
  border: 1px solid rgba(255, 255, 255, 0.22);
  background: rgba(255, 255, 255, 0.13);
  color: var(--color-white);
}

.home-page__hero h1 {
  margin: 22px 0 0;
  font-size: clamp(2.6rem, 6vw, 5.2rem);
  font-weight: 950;
  line-height: 0.95;
}

.home-page__hero p {
  max-width: 620px;
  margin: 22px 0 0;
  color: rgba(255, 255, 255, 0.76);
  font-size: 1.08rem;
  font-weight: 650;
  line-height: 1.7;
}

.home-page__summary {
  display: grid;
  gap: 10px;
}

.home-page__summary div {
  min-height: 72px;
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: center;
  column-gap: 12px;
  padding: 14px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.1);
}

.home-page__summary span {
  color: rgba(255, 255, 255, 0.58);
  font-size: 0.76rem;
  font-weight: 850;
  text-transform: uppercase;
}

.home-page__summary strong {
  grid-column: 2;
  font-size: 1.05rem;
  font-weight: 950;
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
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

.home-page__tile {
  min-height: 210px;
  display: grid;
  align-content: space-between;
  gap: 22px;
  overflow: hidden;
  padding: 20px;
  border: 1px solid rgba(126, 131, 153, 0.18);
  border-radius: 10px;
  background: var(--color-white);
  color: var(--app-text);
  text-decoration: none;
  box-shadow: 0 16px 42px rgba(18, 31, 104, 0.08);
  transition:
    transform 0.18s ease,
    border-color 0.18s ease,
    box-shadow 0.18s ease;
}

.home-page__tile:hover {
  transform: translateY(-4px);
  border-color: rgba(18, 31, 104, 0.2);
  box-shadow: 0 24px 58px rgba(18, 31, 104, 0.14);
}

.home-page__tile-icon {
  width: 54px;
  height: 54px;
  display: grid;
  place-items: center;
  border-radius: 10px;
}

.home-page__tile.is-blue .home-page__tile-icon {
  background: var(--color-primary-50);
  color: var(--app-primary);
}

.home-page__tile.is-red .home-page__tile-icon {
  background: var(--color-danger-50);
  color: var(--app-danger);
}

.home-page__tile.is-steel .home-page__tile-icon {
  background: var(--color-neutral-100);
  color: var(--app-text-soft);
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
  border-radius: 8px;
  background: var(--color-primary-50);
  color: var(--app-primary);
  font-size: 0.78rem;
  font-weight: 900;
}

.home-page__tile.is-disabled {
  pointer-events: none;
  opacity: 0.48;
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
    grid-template-columns: 1fr;
    min-height: auto;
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
