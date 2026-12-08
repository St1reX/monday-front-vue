<script setup lang="ts">
import { Boxes, CalendarDays, CheckCircle2, ExternalLink, Package, PackageCheck, PackageX } from '@lucide/vue'
import ProgressSpinner from 'primevue/progressspinner'
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

import { warehousePublicApiClient } from '@/api/warehouse/WarehousePublicApiClient'
import AnimatedProgressBar from '@/components/common/AnimatedProgressBar.vue'
import { contractorCouriers } from '@/constants/contractors/contractorCouriers.const'
import { formatWeight } from '@/utils/formatting/numberUtils'
import { formatDate } from '@/utils/date/formatDate'
import { publicWarehouseItemReadiness, type PublicWarehouseItemReadiness } from '@/constants/warehouse/warehouseWorkflow.const'
import type { PublicWarehouseOrder } from '@/types/warehouse/responses/warehousePublic.response.types'

const route = useRoute()
const order = ref<PublicWarehouseOrder | null>(null)
const errorMessage = ref<string | null>(null)
const isLoading = ref(true)
const publicToken = computed(() => String(route.params.token ?? ''))
const containers = computed(() => {
  if (order.value?.isSmallOrder) {
    return order.value.packages.map((shipmentPackage) => ({
      ...shipmentPackage,
      trackingUrl: shipmentPackage.hasLabel ? getPackageTrackingUrl(shipmentPackage) : null,
    }))
  }

  return (order.value?.pallets ?? []).map((pallet) => ({ ...pallet, trackingUrl: null }))
})
const containerName = computed(() => order.value?.isSmallOrder ? 'Paczki' : 'Palety')
const readyContainers = computed(() => order.value?.isSmallOrder ? order.value.summary.readyPackageCount : order.value?.summary.readyPalletCount ?? 0)
const totalContainers = computed(() => order.value?.isSmallOrder ? order.value.summary.packageCount : order.value?.summary.palletCount ?? 0)
const itemSectionDescription = computed(() => {
  if (!order.value) return ''
  if (order.value.noContainers) return 'Statusy produkcji i ilości pozycji.'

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

function itemReadiness(readiness: PublicWarehouseItemReadiness): string {
  return readiness === publicWarehouseItemReadiness.ready ? 'Gotowe' : 'W realizacji'
}

function containerLabel(name: string | null): string {
  if (name) return name
  return order.value?.isSmallOrder ? 'Bez paczki' : 'Bez palety'
}

function getPackageTrackingUrl(shipmentPackage: PublicWarehouseOrder['packages'][number]): string | null {
  const trackingNumber = shipmentPackage.trackingNumber?.trim()
  if (!trackingNumber) return null

  switch (shipmentPackage.labelProvider) {
    case contractorCouriers.gls:
      return `https://gls-group.com/PL/pl/sledzenie-paczek/?match=${encodeURIComponent(trackingNumber)}`
    case contractorCouriers.inpost:
      return `https://inpost.pl/sledzenie-przesylek?number=${encodeURIComponent(trackingNumber)}`
    default:
      return null
  }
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
            <span><CalendarDays :size="16" />{{ formatDate(order.dateTo, 'Termin nieustalony') }}</span>
          </div>
        </div>
        <div class="warehouse-public-page__hero-mark"><PackageCheck :size="46" /></div>
      </section>

      <section class="warehouse-public-page__metrics">
        <article><span>Produkty gotowe</span><strong>{{ order.counts.readyQuantity }} / {{ order.counts.totalQuantity }}</strong><AnimatedProgressBar :value="readyPercent" background-color="#e7edf5" aria-label="Postęp gotowych produktów" /></article>
        <article v-if="!order.noContainers"><span>{{ containerName }}</span><strong>{{ totalContainers }}</strong></article>
        <article v-if="!order.noContainers"><span>{{ containerName }} gotowe</span><strong>{{ readyContainers }} / {{ totalContainers }}</strong></article>
        <article><span>Pozycje</span><strong>{{ order.counts.itemCount }}</strong></article>
      </section>

      <div class="warehouse-public-page__grid" :class="{ 'warehouse-public-page__grid--single': order.noContainers }">
        <section class="warehouse-public-page__section">
          <header><div><h2>Pozycje zamówienia</h2><p>{{ itemSectionDescription }}</p></div></header>
          <div v-if="order.items.length" class="warehouse-public-page__items">
            <article v-for="item in order.items" :key="`${item.skuCode}-${item.model}`" class="warehouse-public-page__item" :class="{ 'is-ready': item.readiness === 'ready' }">
              <div><strong><em :class="`is-${item.readiness}`">{{ itemReadiness(item.readiness) }}</em>{{ item.skuCode }}</strong><p>{{ item.model }}<span v-if="item.departmentName">{{ item.departmentName }}</span></p></div>
              <span v-if="!order.noContainers" class="warehouse-public-page__container"><Boxes :size="17" />{{ containerLabel(order.isSmallOrder ? item.packageName : item.palletName) }}</span>
              <b>{{ item.quantity }} <small>szt.</small></b>
            </article>
          </div>
          <p v-else class="warehouse-public-page__empty">Brak pozycji w zamówieniu.</p>
        </section>

        <section v-if="!order.noContainers" class="warehouse-public-page__section">
          <header><div><h2>{{ containerName }} i waga</h2><p>Podsumowanie spakowanych jednostek.</p></div></header>
          <div v-if="containers.length" class="warehouse-public-page__containers">
            <article v-for="container in containers" :key="container.name" :class="{ 'is-ready': container.ready }">
              <div><strong><Boxes :size="18" />{{ container.name }}</strong><p>{{ container.statusLabel }}</p></div>
              <span>{{ formatWeight(container.totalWeightKg, { maximumFractionDigits: 1, unit: 'kg' }) }}</span>
              <a
                v-if="container.trackingUrl"
                :href="container.trackingUrl"
                target="_blank"
                rel="noopener noreferrer"
                class="warehouse-public-page__tracking"
                :aria-label="`Śledź paczkę ${container.name} (otwiera się w nowej karcie)`"
              ><ExternalLink :size="16" />Śledź paczkę</a>
            </article>
          </div>
          <p v-else class="warehouse-public-page__empty">Brak przypisanych {{ order.isSmallOrder ? 'paczek' : 'palet' }}.</p>
        </section>
      </div>
    </template>
  </main>
</template>

<style scoped>
.warehouse-public-page__tracking { display:inline-flex; align-items:center; justify-content:center; gap:8px; grid-column:1 / -1; justify-self:start; padding:8px 12px; border:1px solid var(--app-primary); border-radius:var(--app-radius-md); color:var(--app-primary); background:var(--app-surface); font-size:.86rem; font-weight:700; text-decoration:none; }
.warehouse-public-page__tracking:hover { background:var(--app-bg); }
.warehouse-public-page__tracking:focus-visible { outline:2px solid var(--app-primary); outline-offset:3px; }
.warehouse-public-page { width:min(1180px,calc(100% - 32px)); margin:0 auto; padding:34px 0 42px; color:var(--app-text-heading); }
.warehouse-public-page__hero,.warehouse-public-page__section,.warehouse-public-page__metrics article,.warehouse-public-page__state { border:1px solid var(--app-border); border-radius:var(--app-radius-md); background:var(--app-surface); box-shadow:0 12px 35px rgb(11 39 66 / 8%); }
.warehouse-public-page__hero { display:grid; grid-template-columns:minmax(0,1fr) auto; align-items:center; gap:24px; padding:28px; }
.warehouse-public-page__eyebrow { margin:0 0 8px; color:var(--app-primary); font-size:.78rem; font-weight:800; text-transform:uppercase; }
.warehouse-public-page h1 { margin:0; font-size:clamp(1.75rem,3vw,3rem); line-height:1.05; }.warehouse-public-page h2 { margin:0; font-size:1.1rem; }
.warehouse-public-page__hero-meta { display:flex; flex-wrap:wrap; gap:10px; margin-top:18px; }.warehouse-public-page__hero-meta > span { display:inline-flex; align-items:center; gap:7px; min-height:32px; border-radius:var(--app-radius-pill); padding:.34rem .62rem; background:var(--app-bg); color:var(--app-text-muted); font-size:.86rem; font-weight:700; }.warehouse-public-page__hero-meta .warehouse-public-page__status { background:color-mix(in srgb, var(--color-primary-900) 12%, transparent); color:var(--app-primary); }
.warehouse-public-page__hero-mark { display:grid; place-items:center; width:96px; height:96px; border-radius:var(--app-radius-md); background:var(--app-primary); color:var(--app-on-primary); }.warehouse-public-page__metrics { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:14px; margin-top:18px; }.warehouse-public-page__metrics article { display:grid; gap:8px; padding:18px; box-shadow:none; }.warehouse-public-page__metrics span { color:var(--app-text-muted); font-size:.82rem; font-weight:800; text-transform:uppercase; }.warehouse-public-page__metrics strong { font-size:1.7rem; }
.warehouse-public-page__grid { display:grid; grid-template-columns:minmax(0,1.35fr) minmax(320px,.65fr); gap:18px; align-items:start; margin-top:18px; }.warehouse-public-page__grid--single { grid-template-columns:1fr; }.warehouse-public-page__section { padding:20px; box-shadow:none; }.warehouse-public-page__section header { margin-bottom:14px; }.warehouse-public-page__section header p { margin:4px 0 0; color:var(--app-text-muted); font-size:.9rem; }.warehouse-public-page__items,.warehouse-public-page__containers { display:grid; gap:10px; }.warehouse-public-page__item,.warehouse-public-page__containers article { display:grid; gap:12px; align-items:center; border:1px solid var(--app-border); border-radius:var(--app-radius-md); padding:14px 16px; }.warehouse-public-page__item { grid-template-columns:minmax(0,1fr) minmax(140px,.55fr) auto; }.warehouse-public-page__item.is-ready,.warehouse-public-page__containers article.is-ready { border-color:var(--app-success-border); background:var(--app-success-bg); }.warehouse-public-page__item strong { display:flex; flex-wrap:wrap; align-items:center; gap:8px; }.warehouse-public-page__item em { border-radius:var(--app-radius-pill); padding:.25rem .5rem; font-size:.76rem; font-style:normal; }.warehouse-public-page__item em.is-ready { background:var(--app-success-bg); color:var(--app-success-strong); }.warehouse-public-page__item em.is-production { background:var(--app-border); color:var(--app-primary); }.warehouse-public-page__item p,.warehouse-public-page__containers p { margin:7px 0 0; color:var(--app-text-muted); font-size:.86rem; font-weight:700; }.warehouse-public-page__item p span::before { content:'·'; margin:0 .45rem; }.warehouse-public-page__container { display:flex; align-items:center; gap:8px; color:var(--app-primary); font-size:.88rem; font-weight:800; }.warehouse-public-page__item > b { text-align:right; font-size:1.25rem; }.warehouse-public-page__item small { color:var(--app-text-muted); font-size:.75rem; }.warehouse-public-page__containers article { grid-template-columns:minmax(0,1fr) auto; }.warehouse-public-page__containers strong { display:flex; align-items:center; gap:8px; }.warehouse-public-page__containers article > span { color:var(--app-text-muted); font-weight:800; }.warehouse-public-page__empty { margin:0; padding:1.5rem; border:1px dashed var(--app-border); border-radius:var(--app-radius-md); color:var(--app-text-muted); text-align:center; }.warehouse-public-page__state { display:grid; justify-items:center; gap:9px; min-height:240px; padding:2rem; text-align:center; }.warehouse-public-page__state h1,.warehouse-public-page__state p { margin:0; }.warehouse-public-page__state p { color:var(--app-text-muted); }.warehouse-public-page__state--error svg { color:var(--app-danger-strong); }
@media (max-width:860px) { .warehouse-public-page__hero,.warehouse-public-page__grid { grid-template-columns:1fr; }.warehouse-public-page__hero-mark { display:none; }.warehouse-public-page__metrics { grid-template-columns:repeat(2,minmax(0,1fr)); } }
@media (max-width:560px) { .warehouse-public-page { width:min(100% - 20px,1180px); padding-top:18px; }.warehouse-public-page__hero,.warehouse-public-page__section { padding:16px; }.warehouse-public-page__metrics,.warehouse-public-page__item { grid-template-columns:1fr; }.warehouse-public-page__item > b { text-align:left; } }
</style>
