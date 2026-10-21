import { computed, ref } from 'vue'

import { announcementsApiClient } from '@/api/announcements/AnnouncementsApiClient'
import { useLoadSpinner } from '@/composables/ui/useLoadSpinner'
import type {
  Announcement,
  AnnouncementStats,
} from '@/types/announcements/responses/announcements.response.types'

export function useAdminAnnouncementDetails() {
  const selectedAnnouncement = ref<Announcement | null>(null)
  const stats = ref<AnnouncementStats[]>([])
  const statsLoader = useLoadSpinner()

  const readStats = computed(() => {
    const read = stats.value.filter((item) => item.isRead).length
    const total = stats.value.length
    return { read, total, percent: total ? Math.round((read / total) * 100) : 0 }
  })

  async function selectAnnouncement(announcement: Announcement): Promise<void> {
    selectedAnnouncement.value = announcement
    stats.value = []

    await statsLoader.run(async () => {
      stats.value = await announcementsApiClient.getStats(announcement.id)
    })
  }

  return {
    isLoadingStats: computed(() => statsLoader.isVisible.value),
    readStats,
    selectAnnouncement,
    selectedAnnouncement,
    stats,
  }
}
