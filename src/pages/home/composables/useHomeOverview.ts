import { reactive } from 'vue'
import { announcementsApiClient } from '@/api/announcements/AnnouncementsApiClient'
import { ordersApiClient } from '@/api/orders/OrdersApiClient'
import { shortagesApiClient } from '@/api/shortages/ShortagesApiClient'
import { todoListApiClient } from '@/api/todo-list/TodoListApiClient'
import { useRequireAccess, type AccessRequirement } from '@/composables/auth/useRequireAccess'
import {
  announcementsAccess,
  ordersAccess,
  shortagesAccess,
  todoListAccess,
} from '@/constants/access'
import { orderStatusCodes } from '@/constants/orders/orders.const'
import { TODO_PRIORITIES } from '@/constants/todo-list/todoPriority'
import { useAuthStore } from '@/stores/auth.store'
import moment, { formatDate, formatShortDate } from '@/utils/date/formatDate'

type OverviewItem = {
  id: string | number
  title: string
  description: string
  href: string
  label: string
  severity: 'secondary' | 'info' | 'warn' | 'danger'
}

type OverviewSection = {
  key: 'tasks' | 'orders' | 'shortages' | 'announcements'
  title: string
  description: string
  emptyMessage: string
  access: AccessRequirement
  items: OverviewItem[]
  isLoading: boolean
  error: boolean
  updatedAt: Date | null
}

export function useHomeOverview() {
  const authStore = useAuthStore()
  const { canAccess } = useRequireAccess()
  const sections = reactive<OverviewSection[]>([
    {
      key: 'tasks',
      title: 'Moje zadania',
      description: 'Najwyższy priorytet jako pierwszy',
      emptyMessage: 'Nie masz otwartych zadań. Dobra robota!',
      access: todoListAccess.page,
      items: [],
      isLoading: false,
      error: false,
      updatedAt: null,
    },
    {
      key: 'orders',
      title: 'Terminy zamówień',
      description: 'Najbliższe terminy i zaległości',
      emptyMessage: 'Brak otwartych zamówień z terminem.',
      access: ordersAccess.menu,
      items: [],
      isLoading: false,
      error: false,
      updatedAt: null,
    },
    {
      key: 'shortages',
      title: 'Otwarte braki',
      description: 'Twoje przypisania, potem najstarsze',
      emptyMessage: 'Brak otwartych braków w Twoich działach.',
      access: shortagesAccess.page,
      items: [],
      isLoading: false,
      error: false,
      updatedAt: null,
    },
    {
      key: 'announcements',
      title: 'Do przeczytania',
      description: 'Najnowsze nieprzeczytane ogłoszenia',
      emptyMessage: 'Jesteś na bieżąco z ogłoszeniami.',
      access: announcementsAccess.page,
      items: [],
      isLoading: false,
      error: false,
      updatedAt: null,
    },
  ])

  async function getTasks(): Promise<OverviewItem[]> {
    const tasks = await todoListApiClient.getTasks({ isArchived: false, source: 'users' })
    return tasks
      .filter(
        (task) =>
          !task.isArchived &&
          !task.isDone &&
          task.assignees.some((user) => user.id === authStore.user?.id),
      )
      .sort(
        (a, b) =>
          b.priority - a.priority ||
          a.createdAt.localeCompare(b.createdAt) ||
          a.id.localeCompare(b.id),
      )
      .map((task) => ({
        id: task.id,
        title: task.text,
        description: `Od: ${task.creatorName}`,
        href: '/lista-zadan',
        label: TODO_PRIORITIES[task.priority].label,
        severity: task.priority >= 4 ? 'danger' : task.priority === 3 ? 'warn' : 'secondary',
      }))
  }

  async function getOrders(): Promise<OverviewItem[]> {
    const orders = await ordersApiClient.getOrders({ isArchived: false })
    return orders
      .filter(
        (order) =>
          !order.isArchived &&
          order.dateTo &&
          moment(order.dateTo).isValid() &&
          !order.status?.isTerminal &&
          order.status?.code !== orderStatusCodes.sentToWarehouse,
      )
      .sort((a, b) => moment(a.dateTo).valueOf() - moment(b.dateTo).valueOf() || a.id - b.id)
      .map((order) => {
        const days = moment(order.dateTo).startOf('day').diff(moment().startOf('day'), 'days')
        const basePath = `/dzialy/${order.department.slug}/zamowienia`
        return {
          id: order.id,
          title: order.name || `Zamówienie #${order.id}`,
          description: `${order.department.name} · ${formatDate(order.dateTo)}`,
          href: canAccess(ordersAccess.details) ? `${basePath}/${order.id}` : basePath,
          label:
            days < 0
              ? `Po terminie: ${Math.abs(days)} dni`
              : days === 0
                ? 'Dzisiaj'
                : days === 1
                  ? 'Jutro'
                  : `Za ${days} dni`,
          severity: days < 0 ? 'danger' : days <= 2 ? 'warn' : 'info',
        }
      })
  }

  async function getShortages(): Promise<OverviewItem[]> {
    const shortages = await shortagesApiClient.getShortages({ isArchived: false })
    const isMine = (assignedToId: number | null) => assignedToId === authStore.user?.id
    return shortages
      .filter(
        (shortage) => !shortage.isArchived && !shortage.finishedAt && !shortage.status.isTerminal,
      )
      .sort(
        (a, b) =>
          Number(isMine(b.assignedToId)) - Number(isMine(a.assignedToId)) ||
          (a.timestamp ?? '').localeCompare(b.timestamp ?? '') ||
          a.id - b.id,
      )
      .map((shortage) => ({
        id: shortage.id,
        title:
          shortage.product?.model ||
          shortage.productName ||
          shortage.product?.skuCode ||
          shortage.skuCode ||
          `Brak #${shortage.id}`,
        description: `${shortage.department.name} · ${shortage.quantity} szt.${isMine(shortage.assignedToId) ? ' · Dla Ciebie' : ''}`,
        href: `/dzialy/${shortage.department.slug}/braki`,
        label: shortage.status.label,
        severity: 'warn',
      }))
  }

  async function getAnnouncements(): Promise<OverviewItem[]> {
    const announcements = await announcementsApiClient.getUnreadAnnouncements()
    return announcements
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id - a.id)
      .map((announcement) => ({
        id: announcement.id,
        title: announcement.title,
        description: `${announcement.creatorName ?? 'Ogłoszenie'} · ${formatShortDate(announcement.createdAt)}`,
        href: '/ogloszenia',
        label: 'Nieprzeczytane',
        severity: 'info',
      }))
  }

  const loaders = {
    tasks: getTasks,
    orders: getOrders,
    shortages: getShortages,
    announcements: getAnnouncements,
  }

  async function loadSection(section: OverviewSection): Promise<void> {
    if (section.isLoading || !canAccess(section.access)) return
    section.isLoading = true
    section.error = false
    try {
      section.items = await loaders[section.key]()
      section.updatedAt = new Date()
    } catch {
      section.error = true
    } finally {
      section.isLoading = false
    }
  }

  async function refresh(): Promise<void> {
    await Promise.all(sections.map(loadSection))
  }

  return { sections, canAccess, loadSection, refresh }
}
