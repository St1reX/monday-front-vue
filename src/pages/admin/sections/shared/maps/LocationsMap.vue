<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import * as maplibregl from 'maplibre-gl'
import type { LngLatLike, Map as MapLibreMap } from 'maplibre-gl'
import mapLibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import 'maplibre-gl/dist/maplibre-gl.css'

import { mapTilerStyleUrl } from '@/constants/integrations/maptiler.const'
import { escapeHtml } from '@/utils/formatting/stringUtils'
import type { LocationMapPoint } from './locationMap.types'

maplibregl.setWorkerUrl(mapLibreWorkerUrl)

type ResolvedMapPoint = LocationMapPoint & {
  coordinates: [number, number]
}

const props = withDefaults(defineProps<{
  points: LocationMapPoint[]
  focusedPointId?: string | null
  isLoading?: boolean
  showCoordinates?: boolean
}>(), {
  focusedPointId: null,
  isLoading: false,
  showCoordinates: true,
})

const mapContainer = ref<HTMLDivElement | null>(null)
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

  const resolvedPoints: ResolvedMapPoint[] = props.points
    .filter(hasCoordinates)
    .map((point) => ({
      ...point,
      coordinates: [point.longitude, point.latitude],
    }))

  clearMarkers()
  hasVisiblePoints.value = resolvedPoints.length > 0
  resolvedPoints.forEach(addMarker)

  await nextTick()
  focusMap(resolvedPoints)
}

function hasCoordinates(point: LocationMapPoint): point is LocationMapPoint & {
  latitude: number
  longitude: number
} {
  return point.latitude !== null && point.longitude !== null
}

function addMarker(point: ResolvedMapPoint): void {
  if (!map) return

  const element = document.createElement('button')
  element.type = 'button'
  element.className = `location-map-marker location-map-marker--${point.kind}`
  element.title = point.label
  element.setAttribute('aria-label', point.label)
  element.innerHTML = '<span class="location-map-marker__pin"></span>'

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
    .setHTML(createPopupContent(point, props.showCoordinates))
    .addTo(map)
}

function createPopupContent(point: ResolvedMapPoint, showCoordinates: boolean): string {
  const locationKindLabel = point.kind === 'warehouse'
    ? 'Magazyn'
    : point.kind === 'production-site'
      ? 'Zakład produkcyjny'
      : 'Kontrahent'
  const coordinates = `${point.coordinates[1].toFixed(6)}, ${point.coordinates[0].toFixed(6)}`

  return `
    <div class="location-map-popup">
      <span>${locationKindLabel}</span>
      <strong>${escapeHtml(point.label)}</strong>
      ${point.address ? `<p>${escapeHtml(point.address)}</p>` : ''}
      ${showCoordinates ? `<small>${coordinates}</small>` : ''}
    </div>
  `
}
</script>

<template>
  <div class="locations-map">
    <div ref="mapContainer" class="locations-map__canvas" />
    <div v-if="isLoading || !isMapReady" class="locations-map__status">
      Ładowanie mapy…
    </div>
    <div v-else-if="!hasVisiblePoints && points.length" class="locations-map__status">
      Brak współrzędnych do wyświetlenia na mapie.
    </div>
    <div v-else-if="!points.length" class="locations-map__status">
      Brak lokalizacji do wyświetlenia na mapie.
    </div>
  </div>
</template>

<style scoped>
.locations-map {
  position: relative;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  background: var(--app-border);
}

.locations-map__canvas {
  position: absolute;
  inset: 0;
}

.locations-map__status {
  position: absolute;
  inset: 50% auto auto 50%;
  width: min(320px, calc(100% - 36px));
  transform: translate(-50%, -50%);
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
  padding: 13px 15px;
  background: color-mix(in srgb, var(--color-white) 94%, transparent);
  color: #607089;
  font-size: 0.83rem;
  font-weight: 700;
  line-height: 1.45;
  text-align: center;
  box-shadow: 0 12px 30px rgba(31, 45, 61, 0.12);
}

:global(.location-map-marker) {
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

:global(.location-map-marker__pin) {
  position: absolute;
  bottom: 5px;
  left: 50%;
  width: 16px;
  height: 16px;
  border: 3px solid var(--color-white);
  border-radius: var(--app-radius-pill);
  background: var(--app-primary);
  transform: translateX(-50%);
  box-shadow: 0 3px 10px rgba(35, 48, 75, 0.3);
}

:global(.location-map-marker__pin::after) {
  position: absolute;
  bottom: -7px;
  left: 50%;
  width: 8px;
  height: 8px;
  border-right: 3px solid var(--color-white);
  border-bottom: 3px solid var(--color-white);
  background: var(--app-primary);
  content: '';
  transform: translateX(-50%) rotate(45deg);
}

:global(.location-map-marker--warehouse .location-map-marker__pin),
:global(.location-map-marker--warehouse .location-map-marker__pin::after) {
  background: #1575a7;
}

:global(.maplibregl-popup-content) {
  border-radius: var(--app-radius-md);
  padding: 13px 14px;
  background: var(--app-surface);
  box-shadow: var(--app-shadow-md);
}

:global(.maplibregl-popup-anchor-top .maplibregl-popup-tip),
:global(.maplibregl-popup-anchor-top-left .maplibregl-popup-tip),
:global(.maplibregl-popup-anchor-top-right .maplibregl-popup-tip) {
  border-bottom-color: var(--app-surface);
}

:global(.maplibregl-popup-anchor-bottom .maplibregl-popup-tip),
:global(.maplibregl-popup-anchor-bottom-left .maplibregl-popup-tip),
:global(.maplibregl-popup-anchor-bottom-right .maplibregl-popup-tip) {
  border-top-color: var(--app-surface);
}

:global(.maplibregl-popup-anchor-left .maplibregl-popup-tip) {
  border-right-color: var(--app-surface);
}

:global(.maplibregl-popup-anchor-right .maplibregl-popup-tip) {
  border-left-color: var(--app-surface);
}

:global(.maplibregl-popup-close-button) {
  width: 28px;
  height: 28px;
  border-radius: 0 var(--app-radius-md) 0 var(--app-radius-sm);
  color: var(--app-text-muted);
  font-size: 1.15rem;
}

:global(.maplibregl-popup-close-button:hover) {
  background: var(--app-surface-muted);
}

:global(.location-map-popup) {
  min-width: 180px;
  display: grid;
  gap: 5px;
  color: var(--app-text-heading);
  font-family: inherit;
}

:global(.location-map-popup > span) {
  color: var(--app-primary);
  font-size: 0.67rem;
  font-weight: 850;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

:global(.location-map-popup strong) {
  padding-right: 14px;
  font-size: 0.88rem;
}

:global(.location-map-popup p),
:global(.location-map-popup small) {
  margin: 0;
  color: var(--app-text-muted);
  font-size: 0.75rem;
  line-height: 1.4;
}

:global(.location-map-popup small) {
  color: #8795a8;
  font-size: 0.69rem;
  font-weight: 700;
}
</style>
