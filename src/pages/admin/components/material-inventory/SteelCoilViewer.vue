<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

const props = withDefaults(defineProps<{
  interactive?: boolean
  showLoadingStatus?: boolean
}>(), {
  interactive: false,
  showLoadingStatus: true,
})
const emit = defineEmits<{
  loaded: []
  failed: []
}>()

const canvasContainer = ref<HTMLElement | null>(null)
const isLoading = ref(true)
const hasLoadError = ref(false)
let animationFrame = 0
let resizeObserver: ResizeObserver | undefined
let renderer: THREE.WebGLRenderer | undefined

onMounted(() => {
  const container = canvasContainer.value
  if (!container) return

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100)
  camera.position.set(4, 2.8, 5.8)
  camera.lookAt(0, 0, 0)

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.shadowMap.enabled = true
  container.append(renderer.domElement)

  const coil = new THREE.Group()
  scene.add(coil)
  new GLTFLoader().load('/models/steel-coil.glb', (gltf) => {
    const model = gltf.scene
    const bounds = new THREE.Box3().setFromObject(model)
    const center = bounds.getCenter(new THREE.Vector3())
    const size = bounds.getSize(new THREE.Vector3())
    const longestSide = Math.max(size.x, size.y, size.z)

    model.position.sub(center)
    model.scale.setScalar(2.15 / longestSide)
    model.traverse((node) => {
      if (node instanceof THREE.Mesh) {
        node.castShadow = true
        node.receiveShadow = true
      }
    })
    coil.add(model)
    isLoading.value = false
    emit('loaded')
  }, undefined, () => {
    hasLoadError.value = true
    isLoading.value = false
    emit('failed')
  })
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(2.7, 64),
    new THREE.ShadowMaterial({ color: '#18233a', opacity: 0.13 }),
  )
  floor.rotation.x = -Math.PI / 2
  floor.position.y = -1.62
  floor.receiveShadow = true
  scene.add(floor)
  scene.add(new THREE.HemisphereLight('#f8fbff', '#79869a', 2.8))
  const keyLight = new THREE.DirectionalLight('#ffffff', 3.2)
  keyLight.position.set(3, 5, 4)
  keyLight.castShadow = true
  scene.add(keyLight)
  const fillLight = new THREE.DirectionalLight('#a9baff', 2)
  fillLight.position.set(-4, 1, 2)
  scene.add(fillLight)

  const controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.enablePan = false
  controls.enableZoom = props.interactive
  controls.minDistance = 4.6
  controls.maxDistance = 9
  controls.autoRotate = !props.interactive
  controls.autoRotateSpeed = 1.2
  controls.enabled = props.interactive

  function resize(): void {
    const { width, height } = container!.getBoundingClientRect()
    if (!width || !height || !renderer) return
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    renderer.setSize(width, height, false)
  }

  function render(): void {
    controls.update()
    renderer?.render(scene, camera)
    animationFrame = window.requestAnimationFrame(render)
  }

  resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(container)
  resize()
  render()
})

onBeforeUnmount(() => {
  window.cancelAnimationFrame(animationFrame)
  resizeObserver?.disconnect()
  renderer?.dispose()
})
</script>

<template>
  <div class="steel-coil-viewer" :class="{ 'is-interactive': interactive }">
    <div ref="canvasContainer" class="steel-coil-viewer__canvas" />
    <span v-if="showLoadingStatus && isLoading" class="steel-coil-viewer__status">Ładowanie modelu…</span>
    <span v-else-if="showLoadingStatus && hasLoadError" class="steel-coil-viewer__status">Nie udało się wczytać modelu.</span>
  </div>
</template>

<style scoped>
.steel-coil-viewer {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 180px;
  overflow: hidden;
}

.steel-coil-viewer__canvas,
.steel-coil-viewer__canvas :deep(canvas) {
  width: 100%;
  height: 100%;
}

.steel-coil-viewer__canvas :deep(canvas) {
  display: block;
}

.steel-coil-viewer__status {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  color: #65738a;
  font-size: 0.76rem;
  font-weight: 700;
  pointer-events: none;
}

.steel-coil-viewer.is-interactive {
  cursor: grab;
}

.steel-coil-viewer.is-interactive:active {
  cursor: grabbing;
}
</style>
