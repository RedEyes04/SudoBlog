import { displaySettings } from './navigation'
import { ref } from 'vue'
import type { GearItem, AboutData, SiteConfig, AdminConfig } from '../types'
import { githubUsername } from './projects'

/**
 * Site configuration loaded from /api/config at runtime.
 * After loadConfig() completes, these refs hold live data from the backend.
 */

export const siteConfig = ref<SiteConfig>({
  ...displaySettings(),
  title: 'SudoBlog',
  username: 'visitor',
  hostname: 'sudoblog',
  avatar: '',
  name: '',
  bio: '',
  beian: '',
  githubUsername: '',
})

export const aboutData = ref<AboutData>({
  avatar: '',
  name: '',
  bio: '',
})

export const gear = ref<GearItem[]>([])
export const asciiBanner = ref<string>('')

export const adminConfig: AdminConfig = {
  path: '/admin',
  command: 'admin',
}

export async function loadConfig(): Promise<void> {
  try {
    const res = await fetch('/api/config', { cache: 'no-store' })
    if (!res.ok) return
    const data = await res.json()

    if (data.site) {
      siteConfig.value = {
        ...displaySettings(data.site),
        title: data.site.title || 'SudoBlog',
        username: data.site.username || 'visitor',
        hostname: data.site.hostname || 'sudoblog',
        avatar: data.site.avatar || '',
        thumbnail: data.site.thumbnail || '',
        name: data.site.name || '',
        bio: data.site.bio || '',
        bioEn: data.site.bioEn || '',
        beian: data.site.beian || '',
        githubUsername: data.site.githubUsername || '',
      }

      const icon = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
      if (icon) {
        icon.removeAttribute('type')
        icon.href = siteConfig.value.favicon.trim() || '/terminal.svg'
      }
      if (data.site.githubUsername) {
        githubUsername.value = data.site.githubUsername
      }
    }

    aboutData.value = {
      avatar: siteConfig.value.avatar,
      name: siteConfig.value.name,
      bio: siteConfig.value.bio,
      bioEn: siteConfig.value.bioEn,
    }

    gear.value = data.gear || []
    asciiBanner.value = data.asciiBanner || ''

    if (data.admin) {
      adminConfig.path = data.admin.path?.replace(/\/+$/, '') || '/admin'
      adminConfig.command = data.admin.command || 'admin'
    }
  } catch {
    // Keep defaults
  }
}
