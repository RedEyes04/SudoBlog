import type { DisplaySettings } from '../../data/navigation'
import type { GearItem } from '../../types'
import { defineStore } from 'pinia'
import { ref } from 'vue'
import api from '../api'

export interface SiteSettings extends Partial<DisplaySettings> {
  title: string
  username: string
  hostname: string
  avatar: string
  thumbnail?: string
  name: string
  bio: string
  bioEn?: string
  beian: string
  githubUsername?: string
}

export interface SmtpSettings {
  notifyComments?: boolean
  notifyReplies?: boolean
  notifyFriends?: boolean
  host: string
  port: number
  secure: boolean
  user: string
  pass: string
  from: string
  to: string
}

export interface AdminSettings {
  path?: string
  command?: string
}

export interface ConfigData {
  gear?: GearItem[]
  site: SiteSettings
  asciiBanner: string
  admin?: AdminSettings
  smtp?: SmtpSettings
}

export const useConfigStore = defineStore('config', () => {
  const config = ref<ConfigData>({
    site: {
      title: '',
      username: '',
      hostname: '',
      avatar: '',
      name: '',
      bio: '',
      beian: '',
      githubUsername: '',
    },
    asciiBanner: '',
  })
  const loading = ref(false)

  async function fetchConfig() {
    loading.value = true
    try {
      const { data } = await api.get('/config/admin')
      config.value = data
    } finally {
      loading.value = false
    }
  }

  async function updateConfig(updates: Partial<Omit<ConfigData, 'site'>> & { site?: Partial<SiteSettings> }) {
    const { data } = await api.put('/config', updates)
    config.value = data
    if (updates.asciiBanner !== undefined || updates.gear !== undefined || updates.site !== undefined) {
      try { localStorage.setItem('sudo-banner-updated', String(Date.now())) } catch { /* Refresh on focus */ }
    }
    return data
  }

  return { config, loading, fetchConfig, updateConfig }
})
