<script setup lang="ts">
import { Boxes, CalendarDays, CheckCircle2, Package, PackageCheck, PackageX } from '@lucide/vue'
import ProgressSpinner from 'primevue/progressspinner'
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

import { warehousePublicApiClient } from '@/api/warehouse/WarehousePublicApiClient'
import { publicWarehouseItemReadiness, type PublicWarehouseItemReadiness } from '@/constants/warehouse/warehouseWorkflow.const'
import type { PublicWarehouseOrder } from '@/types/warehouse/responses/warehousePublic.response.types'

const route = useRoute()
const order = ref<PublicWarehouseOrder | null>(null)
const errorMessage = ref<string | null>(null)
const isLoading = ref(true)
const publicToken = computed(() => String(route.params.token ?? ''))
const containers = computed(() => order.value?.isSmallOrder ? order.value.packages : order.value?.pallets ?? [])
const containerName = computed(() => order.value?.isSmallOrder ? 'Paczki' : 'Palety')
const readyContainers = computed(() => order.value?.isSmallOrder ? order.value.summary.readyPackageCount : order.value?.summary.readyPalletCount ?? 0)
const totalContainers = computed(() => order.value?.isSmallOrder ? order.value.summary.packageCount : order.value?.summary.palletCount ?? 0)
const itemSectionDescription = computed(() => {
  if (!order.value) return ''
  if (order.value.noPallets) return 'Statusy produkcji i ilości pozycji.'

  return `Statusy produkcji i przypisanie do ${order.value.isSmallOrder ? 'paczek' : 'palet'}.`
})
const readyPercent = computed(() => {
  if (!order.value?.counts.totalQuantity) return 0
  return Math.round((order.value.counts.readyQuantity / order.value.counts.totalQuantity) * 100)
})

watch(publicToken, () => void loadOrder())
onMounted(() => void loadOrder())

async function loadOrder(): Promise<void> {
  isLoading.value = true
  errorMessage.value = null
  order.value = null
  try {
    order.value = await warehousePublicApiClient.getOrder(publicToken.value)
  } catch {
    errorMessage.value = 'Link jest nieprawidłowy albo zamówienie nie jest już dostępne.'
  } finally {
    isLoading.value = false
  }
}

function formatDate(value: string | null): string {
  if (!value) return 'Termin nieustalony'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Termin nieustalony' : new Intl.DateTimeFormat('pl-PL').format(date)
}

function itemReadiness(readiness: PublicWarehouseItemReadiness): string {
  return readiness === publicWarehouseItemReadiness.ready ? 'Gotowe' : 'W realizacji'
}

function containerLabel(name: string | null): string {
  if (name) return name
  return order.value?.isSmallOrder ? 'Bez paczki' : 'Bez palety'
}

function formatWeight(weight: number): string {
  return `${weight.toLocaleString('pl-PL', { maximumFractionDigits: 1 })} kg`
}
</script>

<template>
  <main class="warehouse-public-page">
    <section v-if="isLoading" class="warehouse-public-page__state"><ProgressSpinner /><h1>Ładowanie podglądu</h1><p>Sprawdzamy link do zamówienia.</p></section>
    <section v-else-if="errorMessage" class="warehouse-public-page__state warehouse-public-page__state--error"><PackageX :size="42" /><h1>Nie można otworzyć podglądu</h1><p>{{ errorMessage }}</p></section>

    <template v-else-if="order">
      <section class="warehouse-public-page__hero">
        <div>
          <p class="warehouse-public-page__eyebrow">Podgląd realizacji zamówienia</p>
          <h1>{{ order.orderNumber }}</h1>
          <div class="warehouse-public-page__hero-meta">
            <span class="warehouse-public-page__status"><CheckCircle2 :size="16" />{{ order.statusLabel }}</span>
            <span><Package :size="16" />{{ order.company || 'Kontrahent' }}</span>
            <span><CalendarDays :size="16" />{{ formatDate(order.dateTo) }}</span>
          </div>
        </div>
        <div class="warehouse-public-page__hero-mark"><PackageCheck :size="46" /></div>
      </section>

      <section class="warehouse-public-page__metrics">
        <article><span>Produkty gotowe</span><strong>{{ order.counts.readyQuantity }} / {{ order.counts.totalQuantity }}</strong><i><b :style="{ width: `${readyPercent}%` }" /></i></article>
        <article v-if="!order.noPallets"><span>{{ containerName }}</span><strong>{{ totalContainers }}</strong></article>
        <article v-if="!order.noPallets"><span>{{ containerName }} gotowe</span><strong>{{ readyContainers }} / {{ totalContainers }}</strong></article>
        <article><span>Pozycje</span><strong>{{ order.counts.itemCount }}</strong></article>
      </section>

      <div class="warehouse-public-page__grid" :class="{ 'warehouse-public-page__grid--single': order.noPallets }">
        <section class="warehouse-public-page__section">
          <header><div><h2>Pozycje zamówienia</h2><p>{{ itemSectionDescription }}</p></div></header>
          <div v-if="order.items.length" class="warehouse-public-page__items">
            <article v-for="item in order.items" :key="`${item.skuCode}-${item.model}`" class="warehouse-public-page__item" :class="{ 'is-ready': item.readiness === 'ready' }">
              <div><strong><em :class="`is-${item.readiness}`">{{ itemReadiness(item.readiness) }}</em>{{ item.skuCode }}</strong><p>{{ item.model }}<span v-if="item.departmentName">{{ item.departmentName }}</span></p></div>
              <span v-if="!order.noPallets" class="warehouse-public-page__container"><Boxes :size="17" />{{ containerLabel(order.isSmallOrder ? item.packageName : item.palletName) }}</span>
              <b>{{ item.quantity }} <small>szt.</small></b>
            </article>
          </div>
          <p v-else class="warehouse-public-page__empty">Brak pozycji w zamówieniu.</p>
        </section>

        <section v-if="!order.noPallets" class="warehouse-public-page__section">
          <header><div><h2>{{ containerName }} i waga</h2><p>Podsumowanie spakowanych jednostek.</p></div></header>
          <div v-if="containers.length" class="warehouse-public-page__containers">
            <article v-for="container in containers" :key="container.name" :class="{ 'is-ready': container.ready }"><div><strong><Boxes :size="18" />{{ container.name }}</strong><p>{{ container.statusLabel }}</p></div><span>{{ formatWeight(container.totalWeightKg) }}</span></article>
          </div>
          <p v-else class="warehouse-public-page__empty">Brak przypisanych {{ order.isSmallOrder ? 'paczek' : 'palet' }}.</p>
        </section>
      </div>
    </template>
  </main>
</template>

<style scoped>
.warehouse-public-page { --public-border:#dce4ee; --public-muted:#607086; width:min(1180px,calc(100% - 32px)); margin:0 auto; padding:34px 0 42px; color:#142033; }
.warehouse-public-page__hero,.warehouse-public-page__section,.warehouse-public-page__metrics article,.warehouse-public-page__state { border:1px solid var(--public-border); border-radius:8px; background:#fff; box-shadow:0 12px 35px rgb(11 39 66 / 8%); }
.warehouse-public-page__hero { display:grid; grid-template-columns:minmax(0,1fr) auto; align-items:center; gap:24px; padding:28px; }
.warehouse-public-page__eyebrow { margin:0 0 8px; color:var(--app-primary); font-size:.78rem; font-weight:800; text-transform:uppercase; }
.warehouse-public-page h1 { margin:0; font-size:clamp(1.75rem,3vw,3rem); line-height:1.05; }.warehouse-public-page h2 { margin:0; font-size:1.1rem; }
.warehouse-public-page__hero-meta { display:flex; flex-wrap:wrap; gap:10px; margin-top:18px; }.warehouse-public-page__hero-meta > span { display:inline-flex; align-items:center; gap:7px; min-height:32px; border-radius:999px; padding:.34rem .62rem; background:#f5f7fb; color:var(--public-muted); font-size:.86rem; font-weight:700; }.warehouse-public-page__hero-meta .warehouse-public-page__status { background:rgb(18 31 104 / 12%); color:var(--app-primary); }
.warehouse-public-page__hero-mark { display:grid; place-items:center; width:96px; height:96px; border-radius:8px; background:var(--app-primary); color:#fff; }.warehouse-public-page__metrics { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:14px; margin-top:18px; }.warehouse-public-page__metrics article { display:grid; gap:8px; padding:18px; box-shadow:none; }.warehouse-public-page__metrics span { color:var(--public-muted); font-size:.82rem; font-weight:800; text-transform:uppercase; }.warehouse-public-page__metrics strong { font-size:1.7rem; }.warehouse-public-page__metrics i { display:block; height:10px; overflow:hidden; border-radius:999px; background:#e7edf5; }.warehouse-public-page__metrics b { display:block; height:100%; border-radius:inherit; background:var(--app-primary); transition:width .3s ease; }
.warehouse-public-page__grid { display:grid; grid-template-columns:minmax(0,1.35fr) minmax(320px,.65fr); gap:18px; align-items:start; margin-top:18px; }.warehouse-public-page__grid--single { grid-template-columns:1fr; }.warehouse-public-page__section { padding:20px; box-shadow:none; }.warehouse-public-page__section header { margin-bottom:14px; }.warehouse-public-page__section header p { margin:4px 0 0; color:var(--public-muted); font-size:.9rem; }.warehouse-public-page__items,.warehouse-public-page__containers { display:grid; gap:10px; }.warehouse-public-page__item,.warehouse-public-page__containers article { display:grid; gap:12px; align-items:center; border:1px solid var(--public-border); border-radius:8px; padding:14px 16px; }.warehouse-public-page__item { grid-template-columns:minmax(0,1fr) minmax(140px,.55fr) auto; }.warehouse-public-page__item.is-ready,.warehouse-public-page__containers article.is-ready { border-color:#bbf7d0; background:#f7fef9; }.warehouse-public-page__item strong { display:flex; flex-wrap:wrap; align-items:center; gap:8px; }.warehouse-public-page__item em { border-radius:999px; padding:.25rem .5rem; font-size:.76rem; font-style:normal; }.warehouse-public-page__item em.is-ready { background:#dcfce7; color:#166534; }.warehouse-public-page__item em.is-production { background:#e8edf5; color:var(--app-primary); }.warehouse-public-page__item p,.warehouse-public-page__containers p { margin:7px 0 0; color:var(--public-muted); font-size:.86rem; font-weight:700; }.warehouse-public-page__item p span::before { content:'·'; margin:0 .45rem; }.warehouse-public-page__container { display:flex; align-items:center; gap:8px; color:var(--app-primary); font-size:.88rem; font-weight:800; }.warehouse-public-page__item > b { text-align:right; font-size:1.25rem; }.warehouse-public-page__item small { color:var(--public-muted); font-size:.75rem; }.warehouse-public-page__containers article { grid-template-columns:minmax(0,1fr) auto; }.warehouse-public-page__containers strong { display:flex; align-items:center; gap:8px; }.warehouse-public-page__containers article > span { color:var(--public-muted); font-weight:800; }.warehouse-public-page__empty { margin:0; padding:1.5rem; border:1px dashed var(--public-border); border-radius:8px; color:var(--public-muted); text-align:center; }.warehouse-public-page__state { display:grid; justify-items:center; gap:9px; min-height:240px; padding:2rem; text-align:center; }.warehouse-public-page__state h1,.warehouse-public-page__state p { margin:0; }.warehouse-public-page__state p { color:var(--public-muted); }.warehouse-public-page__state--error svg { color:#b4233a; }
@media (max-width:860px) { .warehouse-public-page__hero,.warehouse-public-page__grid { grid-template-columns:1fr; }.warehouse-public-page__hero-mark { display:none; }.warehouse-public-page__metrics { grid-template-columns:repeat(2,minmax(0,1fr)); } }
@media (max-width:560px) { .warehouse-public-page { width:min(100% - 20px,1180px); padding-top:18px; }.warehouse-public-page__hero,.warehouse-public-page__section { padding:16px; }.warehouse-public-page__metrics,.warehouse-public-page__item { grid-template-columns:1fr; }.warehouse-public-page__item > b { text-align:left; } }
</style>
