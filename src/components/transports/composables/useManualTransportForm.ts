import { computed, onScopeDispose, reactive, ref, watch } from 'vue'

import {
  driverTransportSocketEvents,
  driverSocketEvents,
} from '@/sockets/drivers/driversSocketEvents.const'
import { machineTypes } from '@/constants/machines/machines.const'
import { driverTransportTypes } from '@/constants/drivers/drivers.const'
import type { Machine } from '@/types/machines/responses/machines.response.types'
import { machinesApiClient } from '@/api/machines/MachinesApiClient'
import { driversApiClient } from '@/api/drivers/DriversApiClient'
import { useSocketEvent } from '@/composables/socket/useSocketEvent'
import type { DriverLocationOption, DriverTransportType } from '@/types/drivers/drivers.types'
import type {
  DriverTransportCargoQuery,
  ManualDriverTransportInput,
} from '@/types/drivers/requests/drivers.request.types'
import type {
  DriverCargoDepartment,
  DriverCargoOrder,
  DriverTransportCargo,
} from '@/types/drivers/responses/driverTransportCargo.response.types'

type FormProps = {
  visible: boolean
  saving: boolean
  error: string
  initialType?: DriverTransportType
}

export function useManualTransportForm(props: Readonly<FormProps>) {
  const form = reactive({
    type: driverTransportTypes.custom as DriverTransportType,
    palletIds: [] as number[],
    laserId: null as number | null,
    departmentId: null as number | null,
    pickupWarehouseId: null as number | null,
    pickupProductionSiteId: null as number | null,
    deliveryWarehouseId: null as number | null,
    deliveryProductionSiteId: null as number | null,
    notes: '',
    weightKg: null as number | null,
  })
  const orders = ref<DriverCargoOrder[]>([])
  const lasers = ref<Machine[]>([])
  const departments = ref<DriverCargoDepartment[]>([])
  const locations = ref<DriverLocationOption[]>([])
  const loadedCargo = ref<DriverTransportCargo[]>([])
  const optionsLoading = ref(false)
  const cargoLoading = ref(false)
  const optionsError = ref('')
  const cargoError = ref('')
  const availabilityChanged = ref(false)
  const loadedKey = ref('')
  let optionsRequest = 0
  let cargoRequest = 0
  let refreshTimer: ReturnType<typeof setTimeout> | undefined

  const availablePallets = computed(
    () =>
      new Map(
        orders.value.flatMap((order) =>
          order.pallets.map((pallet) => [pallet.id, pallet] as const),
        ),
      ),
  )
  const selectedPallets = computed(() =>
    form.palletIds.flatMap((id) => {
      const pallet = availablePallets.value.get(id)
      return pallet ? [pallet] : []
    }),
  )
  const cargo = computed(() =>
    form.type === driverTransportTypes.container ? selectedPallets.value : loadedCargo.value,
  )
  const laserOptions = computed(() =>
    lasers.value.map((laser) => ({
      ...laser,
      label: `${laser.name} · ${laser.productionSite?.name ?? 'Brak lokalizacji'}`,
    })),
  )
  const cargoQuery = computed<DriverTransportCargoQuery | null>(() => {
    if (form.type === driverTransportTypes.cut_parts && form.laserId !== null)
      return { type: driverTransportTypes.cut_parts, laserId: form.laserId }
    if (form.type === driverTransportTypes.finished_shortages && form.departmentId !== null)
      return { type: driverTransportTypes.finished_shortages, departmentId: form.departmentId }
    return null
  })
  const queryKey = computed(() => JSON.stringify(cargoQuery.value))
  const totalQuantity = computed(() => cargo.value.reduce((sum, item) => sum + item.quantity, 0))
  const totalWeight = computed(() =>
    cargo.value.reduce((sum, item) => sum + (item.weightKg ?? 0), 0),
  )
  const canSave = computed(() => {
    const hasPickup = (form.pickupWarehouseId !== null) !== (form.pickupProductionSiteId !== null)
    const hasDelivery =
      (form.deliveryWarehouseId !== null) !== (form.deliveryProductionSiteId !== null)
    const samePlace =
      (form.pickupWarehouseId !== null && form.pickupWarehouseId === form.deliveryWarehouseId) ||
      (form.pickupProductionSiteId !== null &&
        form.pickupProductionSiteId === form.deliveryProductionSiteId)
    const knownPickup = locations.value.some((location) =>
      location.kind === 'warehouse'
        ? location.id === form.pickupWarehouseId
        : location.id === form.pickupProductionSiteId,
    )
    const knownDelivery = locations.value.some((location) =>
      location.kind === 'warehouse'
        ? location.id === form.deliveryWarehouseId
        : location.id === form.deliveryProductionSiteId,
    )
    const knownDepartment =
      form.departmentId === null ||
      departments.value.some((department) => department.id === form.departmentId)
    const validLaser =
      form.type !== driverTransportTypes.cut_parts ||
      lasers.value.some(
        (laser) =>
          laser.id === form.laserId && laser.productionSiteId === form.pickupProductionSiteId,
      )
    return (
      !props.saving &&
      !optionsLoading.value &&
      !optionsError.value &&
      hasPickup &&
      hasDelivery &&
      !samePlace &&
      knownPickup &&
      knownDelivery &&
      knownDepartment &&
      validLaser &&
      form.notes.trim().length <= 5000 &&
      (form.weightKg === null || (Number.isFinite(form.weightKg) && form.weightKg >= 0)) &&
      (form.type === driverTransportTypes.custom
        ? Boolean(form.notes.trim())
        : form.type === driverTransportTypes.container
          ? form.palletIds.length > 0 && selectedPallets.value.length === form.palletIds.length
          : Boolean(cargoQuery.value) &&
            !cargoLoading.value &&
            !cargoError.value &&
            loadedKey.value === queryKey.value &&
            cargo.value.length > 0)
    )
  })

  async function loadOptions(): Promise<void> {
    if (!props.visible) return
    const request = ++optionsRequest
    optionsLoading.value = true
    optionsError.value = ''
    try {
      const [loadedOrders, loadedLasers, loadedDepartments, loadedLocations] = await Promise.all([
        form.type === driverTransportTypes.container ? driversApiClient.getCargoOrders() : Promise.resolve([]),
        machinesApiClient.getMachines({ type: machineTypes.LASER, active: true }),
        driversApiClient.getCargoDepartments(),
        driversApiClient.getTransportLocations(),
      ])
      if (request !== optionsRequest || !props.visible) return
      const previousPallets = selectedPallets.value
      orders.value = loadedOrders
      if (form.type === driverTransportTypes.container) {
        const remainingIds = form.palletIds.filter((id) => availablePallets.value.has(id))
        form.palletIds = remainingIds
        if (JSON.stringify(previousPallets) !== JSON.stringify(selectedPallets.value))
          availabilityChanged.value = true
      }
      lasers.value = loadedLasers.filter((laser) => laser.productionSiteId !== null)
      departments.value = loadedDepartments
      locations.value = loadedLocations.map((location) => ({
        id: location.id,
        kind: location.kind,
        label: `${location.kind === 'warehouse' ? 'Magazyn' : 'Produkcja'} · ${location.name}`,
      }))
    } catch (error) {
      if (request === optionsRequest)
        optionsError.value =
          error instanceof Error ? error.message : 'Nie udało się pobrać opcji transportu.'
    } finally {
      if (request === optionsRequest) optionsLoading.value = false
    }
  }

  async function loadCargo(): Promise<void> {
    const request = ++cargoRequest
    const query = cargoQuery.value
    const key = queryKey.value
    cargoError.value = ''
    if (!props.visible || !query) {
      loadedCargo.value = []
      cargoLoading.value = false
      loadedKey.value = ''
      availabilityChanged.value = false
      return
    }
    const previousKey = loadedKey.value
    const previousCargo = cargo.value
    if (previousKey !== key) {
      loadedCargo.value = []
      availabilityChanged.value = false
    }
    cargoLoading.value = true
    try {
      const loaded = await driversApiClient.getAvailableCargo(query)
      if (request !== cargoRequest || !props.visible || key !== queryKey.value) return
      if (previousKey === key && JSON.stringify(previousCargo) !== JSON.stringify(loaded))
        availabilityChanged.value = true
      loadedCargo.value = loaded
      loadedKey.value = key
    } catch (error) {
      if (request === cargoRequest) {
        loadedKey.value = ''
        cargoError.value =
          error instanceof Error ? error.message : 'Nie udało się pobrać dostępnego ładunku.'
      }
    } finally {
      if (request === cargoRequest) cargoLoading.value = false
    }
  }

  async function refreshAvailability(): Promise<void> {
    if (!props.visible || props.saving) return
    await Promise.all([loadOptions(), loadCargo()])
  }

  function buildInput(): ManualDriverTransportInput {
    const selectedCargo = form.type === driverTransportTypes.custom ? [] : cargo.value
    return {
      type: form.type,
      departmentId:
        form.type === driverTransportTypes.cut_parts || form.type === driverTransportTypes.container ? null : form.departmentId,
      pickupWarehouseId: form.pickupWarehouseId,
      pickupProductionSiteId: form.pickupProductionSiteId,
      deliveryWarehouseId: form.deliveryWarehouseId,
      deliveryProductionSiteId: form.deliveryProductionSiteId,
      notes: form.notes.trim() || null,
      weightKg: form.type === driverTransportTypes.container ? null : form.weightKg,
      palletIds: selectedCargo.filter((item) => item.kind === 'pallet').map((item) => item.id),
      orderItemIds: selectedCargo
        .filter((item) => item.kind === 'order_item')
        .map((item) => item.id),
      shortageIds: selectedCargo.filter((item) => item.kind === 'shortage').map((item) => item.id),
      expectedCargo: selectedCargo.map(({ kind, id, quantity }) => ({ kind, id, quantity })),
    }
  }

  watch(
    () => form.type,
    () => {
      form.palletIds = []
      availabilityChanged.value = false
      loadedCargo.value = []
      loadedKey.value = ''
      form.laserId = null
      form.departmentId = null
      form.weightKg = null
      if (form.type === driverTransportTypes.cut_parts) {
        form.pickupWarehouseId = null
        form.pickupProductionSiteId = null
      }
    },
    { flush: 'sync' },
  )
  watch([() => form.laserId, lasers], ([id]) => {
    if (form.type !== driverTransportTypes.cut_parts) return
    form.pickupWarehouseId = null
    form.pickupProductionSiteId =
      lasers.value.find((laser) => laser.id === id)?.productionSiteId ?? null
    if (form.deliveryProductionSiteId === form.pickupProductionSiteId)
      form.deliveryProductionSiteId = null
  })
  watch(queryKey, () => {
    void loadCargo()
  })
  watch(
    () => props.visible,
    (visible) => {
      if (!visible) {
        optionsRequest++
        cargoRequest++
        return
      }
      Object.assign(form, {
        type: props.initialType ?? driverTransportTypes.custom,
        palletIds: [],
        laserId: null,
        departmentId: null,
        pickupWarehouseId: null,
        pickupProductionSiteId: null,
        deliveryWarehouseId: null,
        deliveryProductionSiteId: null,
        notes: '',
        weightKg: null,
      })
      loadedCargo.value = []
      loadedKey.value = ''
      cargoError.value = ''
      availabilityChanged.value = false
      void refreshAvailability()
    },
    { immediate: true },
  )
  watch(
    () => props.error,
    (error) => {
      if (error && props.visible) void refreshAvailability()
    },
  )
  watch([() => props.visible, () => form.type], ([visible, type], [wasVisible, previousType]) => {
    if (visible && wasVisible && type !== previousType) void refreshAvailability()
  })

  function scheduleRefresh(): void {
    if (!props.visible || props.saving) return
    if (refreshTimer) clearTimeout(refreshTimer)
    refreshTimer = setTimeout(() => {
      void refreshAvailability()
    }, 150)
  }
  for (const event of [...Object.values(driverTransportSocketEvents), driverSocketEvents.cargoChanged])
    useSocketEvent(event, scheduleRefresh)
  useSocketEvent('connect', scheduleRefresh)
  onScopeDispose(() => {
    optionsRequest++
    cargoRequest++
    if (refreshTimer) clearTimeout(refreshTimer)
  })

  return {
    form,
    orders,
    laserOptions,
    departments,
    locations,
    cargo,
    cargoQuery,
    canSave,
    totalQuantity,
    totalWeight,
    optionsLoading,
    cargoLoading,
    optionsError,
    cargoError,
    availabilityChanged,
    refreshAvailability,
    buildInput,
  }
}
