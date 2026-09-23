<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import * as maplibregl from 'maplibre-gl'
import type { LngLatLike, Map as MapLibreMap } from 'maplibre-gl'
import mapLibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import 'maplibre-gl/dist/maplibre-gl.css'

import { createMapTilerGeocodingUrl, mapTilerStyleUrl } from '@/constants/maptiler.const'
import type { CompanyLocationMapPoint } from '@/types/locations/locationsMap.types'

maplibregl.setWorkerUrl(mapLibreWorkerUrl)

type ResolvedMapPoint = CompanyLocationMapPoint & {
  coordinates: [number, number]
}

const props = withDefaults(defineProps<{
  points: CompanyLocationMapPoint[]
  focusedPointId?: string | null
}>(), {
  focusedPointId: null,
})

const mapContainer = ref<HTMLDivElement | null>(null)
const isResolving = ref(false)
const hasVisiblePoints = ref(false)
let map: MapLibreMap | null = null
let markers: maplibregl.Marker[] = []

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
  element.innerHTML = `<span class="company-location-marker__dot"></span><span class="company-location-marker__label">${escapeHtml(point.label)}</span>`

  const marker = new maplibregl.Marker({ element, anchor: 'bottom' })
    .setLngLat(point.coordinates as LngLatLike)
    .addTo(map)

  element.addEventListener('click', () => {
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
  markers.forEach((marker) => marker.remove())
  markers = []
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
</script>

<template>
  <div class="company-locations-map">
    <div ref="mapContainer" class="company-locations-map__canvas" />
    <div v-if="isResolving" class="company-locations-map__status">Ustalanie pozycji lokalizacji…</div>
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
  display: flex;
  align-items: center;
  gap: 7px;
  border: 0;
  padding: 0;
  background: transparent;
  color: #243149;
  cursor: pointer;
}

:global(.company-location-marker__dot) {
  width: 15px;
  height: 15px;
  flex: 0 0 auto;
  border: 3px solid #fff;
  border-radius: 999px;
  background: var(--app-primary);
  box-shadow: 0 3px 10px rgba(35, 48, 75, 0.3);
}

:global(.company-location-marker--warehouse .company-location-marker__dot) {
  background: #1575a7;
}

:global(.company-location-marker__label) {
  max-width: 190px;
  overflow: hidden;
  border: 1px solid rgba(215, 224, 236, 0.95);
  border-radius: 999px;
  padding: 5px 9px;
  background: rgba(255, 255, 255, 0.96);
  font-family: inherit;
  font-size: 0.72rem;
  font-weight: 800;
  text-overflow: ellipsis;
  white-space: nowrap;
  box-shadow: 0 3px 10px rgba(35, 48, 75, 0.12);
}
</style>
