<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { motion, useReducedMotion } from 'motion-v'
import {
  ArrowUpRight,
  BellRing,
  CalendarClock,
  CheckCheck,
  ChevronDown,
  CircleCheck,
  ListTodo,
  LockKeyhole,
  PackageSearch,
  RefreshCw,
} from '@lucide/vue'
import Button from 'primevue/button'
import Card from 'primevue/card'
import Message from 'primevue/message'
import Skeleton from 'primevue/skeleton'
import Tag from 'primevue/tag'
import { formatLocalizedDate } from '@/utils/date/formatDate'
import { useHomeOverview } from '../composables/useHomeOverview'

const { sections, canAccess, loadSection, refresh } = useHomeOverview()
const isExpanded = ref(false)
const reducedMotion = useReducedMotion()
const contentElement = ref<HTMLDivElement | null>(null)
const contentHeight = ref(0)
let contentObserver: ResizeObserver | undefined

onMounted(() => {
  if (!contentElement.value) return

  contentObserver = new ResizeObserver(() => {
    contentHeight.value = contentElement.value?.getBoundingClientRect().height ?? 0
  })
  contentObserver.observe(contentElement.value)
})

onBeforeUnmount(() => contentObserver?.disconnect())
const icons = {
  tasks: ListTodo,
  orders: CalendarClock,
  shortages: PackageSearch,
  announcements: BellRing,
}
const isLoading = computed(() => sections.some((section) => section.isLoading))

function togglePanel(): void {
  isExpanded.value = !isExpanded.value
  if (isExpanded.value) void refresh()
}
</script>

<template>
  <Card class="home-overview" aria-labelledby="home-overview-title">
    <template #content>
      <header class="home-overview__header">
        <div>
          <span class="home-overview__eyebrow"
            ><CircleCheck :size="14" aria-hidden="true" /> Centrum pracy</span
          >
          <h2 id="home-overview-title">Twój dzień w skrócie</h2>
          <p>Zadania, terminy, braki i ogłoszenia — zajrzyj, kiedy potrzebujesz.</p>
        </div>
        <div class="home-overview__actions">
          <Button
            v-if="isExpanded"
            label="Odśwież"
            severity="secondary"
            outlined
            size="small"
            :loading="isLoading"
            @click="refresh"
          >
            <template #icon><RefreshCw :size="15" aria-hidden="true" /></template>
          </Button>
          <Button
            :label="isExpanded ? 'Zwiń panel' : 'Pokaż panel'"
            :severity="isExpanded ? 'secondary' : 'primary'"
            :outlined="isExpanded"
            size="small"
            :aria-expanded="isExpanded"
            aria-controls="home-overview-content"
            @click="togglePanel"
          >
            <template #icon>
              <motion.span
                class="home-overview__chevron"
                :animate="{ rotate: isExpanded ? 180 : 0 }"
                :transition="{ duration: reducedMotion ? 0 : 0.25 }"
                ><ChevronDown :size="16" aria-hidden="true"
              /></motion.span>
            </template>
          </Button>
        </div>
      </header>

      <motion.div
        id="home-overview-content"
        :inert="!isExpanded"
        :aria-hidden="!isExpanded"
        class="home-overview__reveal"
        :initial="false"
        :animate="{ height: isExpanded ? contentHeight : 0, opacity: isExpanded ? 1 : 0 }"
        :transition="{ duration: reducedMotion ? 0 : 0.35, ease: [0.22, 1, 0.36, 1] }"
      >
        <div
          ref="contentElement"
          class="home-overview__grid"
          role="region"
          aria-labelledby="home-overview-title"
        >
          <section
            v-for="section in sections"
            :key="section.key"
            class="overview-section"
            :class="`overview-section--${section.key}`"
            :aria-labelledby="`overview-${section.key}`"
            :aria-busy="section.isLoading"
          >
            <header class="overview-section__header">
              <span class="overview-section__icon"
                ><component :is="icons[section.key]" :size="20" aria-hidden="true"
              /></span>
              <div class="overview-section__heading">
                <h3 :id="`overview-${section.key}`">{{ section.title }}</h3>
                <p>{{ section.description }}</p>
              </div>
              <Tag
                v-if="canAccess(section.access) && !section.isLoading && !section.error"
                :value="section.items.length"
                severity="secondary"
                rounded
              />
            </header>

            <div v-if="!canAccess(section.access)" class="overview-section__empty">
              <LockKeyhole :size="24" aria-hidden="true" />
              <p>Nie masz dostępu do tego obszaru.</p>
            </div>
            <div
              v-else-if="section.isLoading"
              class="overview-section__skeleton"
              role="status"
              aria-label="Ładowanie danych"
            >
              <div v-for="index in 3" :key="index">
                <Skeleton width="75%" height="0.85rem" /><Skeleton width="50%" height="0.65rem" />
              </div>
            </div>
            <div v-else-if="section.error" class="overview-section__error" role="status">
              <Message severity="error" :closable="false">Nie udało się pobrać danych.</Message>
              <Button
                label="Spróbuj ponownie"
                size="small"
                severity="secondary"
                text
                @click="loadSection(section)"
              />
            </div>
            <div v-else-if="!section.items.length" class="overview-section__empty">
              <CheckCheck :size="28" aria-hidden="true" />
              <p>{{ section.emptyMessage }}</p>
            </div>
            <ol v-else class="overview-section__list">
              <li v-for="(item, index) in section.items.slice(0, 3)" :key="item.id">
                <RouterLink :to="item.href" class="overview-section__item">
                  <span class="overview-section__number">{{
                    String(index + 1).padStart(2, '0')
                  }}</span>
                  <div class="overview-section__copy">
                    <strong>{{ item.title }}</strong>
                    <span>{{ item.description }}</span>
                    <Tag :value="item.label" :severity="item.severity" />
                  </div>
                  <ArrowUpRight :size="15" class="overview-section__arrow" aria-hidden="true" />
                </RouterLink>
              </li>
            </ol>

            <footer
              v-if="canAccess(section.access) && !section.isLoading && !section.error"
              class="overview-section__footer"
            >
              <span>{{
                section.items.length
                  ? `Pokazano ${Math.min(3, section.items.length)} z ${section.items.length}`
                  : 'Wszystko sprawdzone'
              }}</span>
              <span v-if="section.updatedAt"
                >Stan na {{ formatLocalizedDate(section.updatedAt, 'HH:mm') }}</span
              >
            </footer>
          </section>
        </div>
      </motion.div>
    </template>
  </Card>
</template>

<style scoped>
.home-overview {
  overflow: hidden;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-lg);
  background: var(--app-surface);
  box-shadow: var(--app-shadow-md);
}
.home-overview :deep(.p-card-body),
.home-overview :deep(.p-card-content) {
  padding: 0;
  gap: 0;
}
.home-overview__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding: 20px 28px;
  background: linear-gradient(110deg, var(--app-surface-tinted), var(--app-surface));
}
.home-overview__eyebrow {
  display: flex;
  align-items: center;
  gap: 7px;
  color: var(--app-primary);
  font-size: 0.7rem;
  font-weight: 800;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}
.home-overview__header h2 {
  margin: 8px 0 6px;
  color: var(--app-text);
  font-size: clamp(1.3rem, 2vw, 1.65rem);
  letter-spacing: -0.035em;
}
.home-overview__header p {
  margin: 0;
  color: var(--app-text-muted);
  font-size: 0.85rem;
  line-height: 1.5;
}
.home-overview__header :deep(.p-button) {
  flex-shrink: 0;
}
.home-overview__actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.home-overview__chevron {
  display: inline-flex;
}
.home-overview__reveal {
  overflow: hidden;
}
.home-overview__grid {
  display: grid;
  border-top: 1px solid var(--app-border);
  grid-template-columns: repeat(4, minmax(0, 1fr));
}
.overview-section {
  --section-accent: var(--app-primary);
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: 22px 18px 16px;
}
.overview-section + .overview-section {
  border-inline-start: 1px solid var(--app-border);
}
.overview-section--orders {
  --section-accent: var(--app-info);
}
.overview-section--shortages {
  --section-accent: var(--app-warning);
}
.overview-section--announcements {
  --section-accent: var(--app-text-soft);
}
.overview-section__header {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin-bottom: 18px;
}
.overview-section__icon {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 38px;
  height: 38px;
  border: 1px solid color-mix(in srgb, var(--section-accent) 15%, transparent);
  border-radius: 12px;
  color: var(--section-accent);
  background: color-mix(in srgb, var(--section-accent) 8%, var(--app-surface));
}
.overview-section__heading {
  flex: 1;
  min-width: 0;
}
.overview-section__heading h3 {
  margin: 1px 0 5px;
  font-size: 0.92rem;
  color: var(--app-text);
  letter-spacing: -0.02em;
}
.overview-section__heading p {
  margin: 0;
  color: var(--app-text-muted);
  font-size: 0.72rem;
  line-height: 1.5;
}
.overview-section__list {
  display: grid;
  gap: 4px;
  padding: 0;
  margin: 0 0 16px;
  list-style: none;
}
.overview-section__item {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 14px 8px;
  border-radius: var(--app-radius-md);
  color: var(--app-text);
  text-decoration: none;
  transition: background 0.15s ease;
}
.overview-section__list li + li {
  border-top: 1px solid var(--app-border);
}
.overview-section__item:hover {
  background: var(--app-surface-tinted);
}
.overview-section__item:focus-visible {
  outline: 2px solid var(--app-primary);
  outline-offset: 2px;
}
.overview-section__number {
  padding-top: 2px;
  color: var(--app-text-muted);
  font-size: 0.68rem;
  font-variant-numeric: tabular-nums;
}
.overview-section__copy {
  display: grid;
  justify-items: start;
  gap: 7px;
  flex: 1;
  min-width: 0;
}
.overview-section__copy strong {
  display: -webkit-box;
  overflow: hidden;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow-wrap: anywhere;
  font-size: 0.84rem;
  font-weight: 650;
  line-height: 1.55;
}
.overview-section__copy > span {
  color: var(--app-text-muted);
  font-size: 0.72rem;
  overflow-wrap: anywhere;
  line-height: 1.5;
}
.overview-section__copy :deep(.p-tag) {
  max-width: 100%;
  font-size: 0.64rem;
  white-space: normal;
}
.overview-section__arrow {
  flex-shrink: 0;
  margin-top: 3px;
  color: var(--app-text-muted);
}
.overview-section__empty {
  display: grid;
  align-content: center;
  justify-items: center;
  gap: 10px;
  min-height: 200px;
  padding: 24px 12px;
  color: var(--app-text-muted);
  text-align: center;
}
.overview-section__empty > svg {
  color: var(--section-accent);
}
.overview-section__empty p {
  margin: 0;
  max-width: 25ch;
  font-size: 0.82rem;
  line-height: 1.6;
}
.overview-section__skeleton {
  display: grid;
  gap: 26px;
  padding: 16px 8px;
  min-height: 240px;
}
.overview-section__skeleton > div {
  display: grid;
  gap: 12px;
}
.overview-section__error {
  display: grid;
  justify-items: start;
  align-content: center;
  gap: 12px;
  min-height: 200px;
}
.overview-section__footer {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 6px;
  margin-top: auto;
  padding-top: 14px;
  border-top: 1px solid var(--app-border);
  color: var(--app-text-muted);
  font-size: 0.65rem;
}
@media (max-width: 1350px) {
  .home-overview__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .overview-section:nth-child(3) {
    border-inline-start: 0;
  }
  .overview-section:nth-child(n + 3) {
    border-top: 1px solid var(--app-border);
  }
}
@media (max-width: 640px) {
  .home-overview__header {
    align-items: flex-start;
    padding: 20px;
    flex-wrap: wrap;
  }
  .home-overview__grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .overview-section {
    padding: 20px;
  }
  .overview-section + .overview-section {
    border-inline-start: 0;
    border-top: 1px solid var(--app-border);
  }
}
</style>
