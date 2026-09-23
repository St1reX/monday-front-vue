<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import * as maplibregl from 'maplibre-gl'
import type { LngLatLike, Map as MapLibreMap } from 'maplibre-gl'
import mapLibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import 'maplibre-gl/dist/maplibre-gl.css'

import { createMapTilerGeocodingUrl, mapTilerStyleUrl } from '@/constants/integrations/maptiler.const'
import type { CompanyLocationMapPoint } from '@/types/locations/locationsMap.types'

maplibregl.setWorkerUrl(mapLibreWorkerUrl)

type ResolvedMapPoint = CompanyLocationMapPoint & {
  coordinates: [number, number]
}

const props = withDefaults(defineProps<{
  points: CompanyLocationMapPoint[]
  focusedPointId?: string | null
  isLoading?: boolean
}>(), {
  focusedPointId: null,
  isLoading: false,
})

const mapContainer = ref<HTMLDivElement | null>(null)
const isResolving = ref(false)
const hasVisiblePoints = ref(false)
const isMapReady = ref(false)
let map: MapLibreMap | null = null
let markers: maplibregl.Marker[] = []
let activePopup: maplibregl.Popup | null = null

watch(
  () => [props.points, props.focusedPointId] as const,
  () => {
    void renderPoints()
  },
  { deep: true },
)

watch(mapContainer, (container) => {
  if (!container || map) return

  const createdMap = new maplibregl.Map({
    container,
    style: mapTilerStyleUrl,
    center: [19.1451, 51.9194],
    zoom: 5.4,
  })
  map = createdMap
  createdMap.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right')
  createdMap.on('load', () => {
    isMapReady.value = true
    void renderPoints()
  })
})

onBeforeUnmount(() => {
  clearMarkers()
  map?.remove()
  map = null
})

async function renderPoints(): Promise<void> {
  if (!map || !map.isStyleLoaded()) return

  isResolving.value = true
  const resolvedPoints = (await Promise.all(props.points.map(resolvePoint))).filter(
    (point): point is ResolvedMapPoint => point !== null,
  )
  isResolving.value = false

  clearMarkers()
  hasVisiblePoints.value = resolvedPoints.length > 0
  resolvedPoints.forEach(addMarker)

  await nextTick()
  focusMap(resolvedPoints)
}

async function resolvePoint(point: CompanyLocationMapPoint): Promise<ResolvedMapPoint | null> {
  if (point.latitude !== null && point.longitude !== null) {
    return {
      ...point,
      coordinates: [point.longitude, point.latitude],
    }
  }

  if (!point.address) return null

  try {
    const response = await fetch(createMapTilerGeocodingUrl(point.address))
    if (!response.ok) return null

    const result = await response.json() as { features?: Array<{ center?: [number, number] }> }
    const coordinates = result.features?.[0]?.center
    if (!coordinates) return null

    return { ...point, coordinates }
  } catch {
    return null
  }
}

function addMarker(point: ResolvedMapPoint): void {
  if (!map) return

  const element = document.createElement('button')
  element.type = 'button'
  element.className = `company-location-marker company-location-marker--${point.kind}`
  element.title = point.label
  element.setAttribute('aria-label', point.label)
  element.innerHTML = '<span class="company-location-marker__pin"></span>'

  const marker = new maplibregl.Marker({ element, anchor: 'bottom' })
    .setLngLat(point.coordinates as LngLatLike)
    .addTo(map)

  element.addEventListener('click', () => {
    openPopup(point)
    map?.flyTo({ center: point.coordinates, zoom: 15, essential: true })
  })
  markers.push(marker)
}

function focusMap(points: ResolvedMapPoint[]): void {
  if (!map || points.length === 0) return

  const focusedPoint = points.find((point) => point.id === props.focusedPointId)
  if (focusedPoint) {
    map.flyTo({ center: focusedPoint.coordinates, zoom: 15, essential: true })
    return
  }

  if (points.length === 1) {
    const firstPoint = points[0]
    if (!firstPoint) return

    map.flyTo({ center: firstPoint.coordinates, zoom: 13, essential: true })
    return
  }

  const firstPoint = points[0]
  if (!firstPoint) return

  const bounds = points.reduce(
    (result, point) => result.extend(point.coordinates),
    new maplibregl.LngLatBounds(firstPoint.coordinates, firstPoint.coordinates),
  )
  map.fitBounds(bounds, { padding: 80, maxZoom: 13, duration: 0 })
}

function clearMarkers(): void {
  activePopup?.remove()
  activePopup = null
  markers.forEach((marker) => marker.remove())
  markers = []
}

function openPopup(point: ResolvedMapPoint): void {
  if (!map) return

  activePopup?.remove()
  activePopup = new maplibregl.Popup({
    anchor: 'bottom',
    closeButton: true,
    closeOnClick: false,
    offset: 14,
  })
    .setLngLat(point.coordinates)
    .setHTML(createPopupContent(point))
    .addTo(map)
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>'"]/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    "'": '&#39;',
    '"': '&quot;',
  })[character] ?? character)
}

function createPopupContent(point: ResolvedMapPoint): string {
  const locationKindLabel = point.kind === 'warehouse' ? 'Magazyn' : 'Zakład produkcyjny'
  const coordinates = `${point.coordinates[1].toFixed(6)}, ${point.coordinates[0].toFixed(6)}`

  return `
    <div class="company-location-popup">
      <span>${locationKindLabel}</span>
      <strong>${escapeHtml(point.label)}</strong>
      ${point.address ? `<p>${escapeHtml(point.address)}</p>` : ''}
      <small>${coordinates}</small>
    </div>
  `
}
</script>

<template>
  <div class="company-locations-map">
    <div ref="mapContainer" class="company-locations-map__canvas" />
    <div v-if="isLoading || !isMapReady || isResolving" class="company-locations-map__status">
      Ładowanie mapy…
    </div>
    <div v-else-if="!hasVisiblePoints && points.length" class="company-locations-map__status">
      Brak współrzędnych lub danych adresowych do wyświetlenia na mapie.
    </div>
    <div v-else-if="!points.length" class="company-locations-map__status">
      Brak lokalizacji do wyświetlenia na mapie.
    </div>
  </div>
</template>

<style scoped>
.company-locations-map {
  position: relative;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  background: #e8edf3;
}

.company-locations-map__canvas {
  position: absolute;
  inset: 0;
}

.company-locations-map__status {
  position: absolute;
  inset: 50% auto auto 50%;
  width: min(320px, calc(100% - 36px));
  transform: translate(-50%, -50%);
  border: 1px solid #dce4ef;
  border-radius: 8px;
  padding: 13px 15px;
  background: rgba(255, 255, 255, 0.94);
  color: #607089;
  font-size: 0.83rem;
  font-weight: 700;
  line-height: 1.45;
  text-align: center;
  box-shadow: 0 12px 30px rgba(31, 45, 61, 0.12);
}

:global(.company-location-marker) {
  /* MapLibre positions markers with transforms; keep them out of document flow. */
  position: absolute;
  width: 20px;
  height: 26px;
  display: flex;
  border: 0;
  padding: 0;
  background: transparent;
  color: #243149;
  cursor: pointer;
}

:global(.company-location-marker__pin) {
  position: absolute;
  bottom: 5px;
  left: 50%;
  width: 16px;
  height: 16px;
  border: 3px solid #fff;
  border-radius: 999px;
  background: var(--app-primary);
  transform: translateX(-50%);
  box-shadow: 0 3px 10px rgba(35, 48, 75, 0.3);
}

:global(.company-location-marker__pin::after) {
  position: absolute;
  bottom: -7px;
  left: 50%;
  width: 8px;
  height: 8px;
  border-right: 3px solid #fff;
  border-bottom: 3px solid #fff;
  background: var(--app-primary);
  content: '';
  transform: translateX(-50%) rotate(45deg);
}

:global(.company-location-marker--warehouse .company-location-marker__pin),
:global(.company-location-marker--warehouse .company-location-marker__pin::after) {
  background: #1575a7;
}

:global(.maplibregl-popup-content) {
  border-radius: 8px;
  padding: 13px 14px;
  box-shadow: 0 10px 30px rgba(31, 45, 61, 0.18);
}

:global(.maplibregl-popup-close-button) {
  width: 28px;
  height: 28px;
  border-radius: 0 8px 0 6px;
  color: #718096;
  font-size: 1.15rem;
}

:global(.maplibregl-popup-close-button:hover) {
  background: #f2f5f9;
}

:global(.company-location-popup) {
  min-width: 180px;
  display: grid;
  gap: 5px;
  color: #26344b;
  font-family: inherit;
}

:global(.company-location-popup > span) {
  color: var(--app-primary);
  font-size: 0.67rem;
  font-weight: 850;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

:global(.company-location-popup strong) {
  padding-right: 14px;
  font-size: 0.88rem;
}

:global(.company-location-popup p),
:global(.company-location-popup small) {
  margin: 0;
  color: #65748a;
  font-size: 0.75rem;
  line-height: 1.4;
}

:global(.company-location-popup small) {
  color: #8795a8;
  font-size: 0.69rem;
  font-weight: 700;
}
</style>
