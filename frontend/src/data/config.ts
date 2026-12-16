import { ref } from 'vue'
import type { GearItem, AboutData, SiteConfig, AdminConfig } from '../types'
import { githubUsername } from './projects'

/**
 * Site configuration loaded from /api/config at runtime.
 * After loadConfig() completes, these refs hold live data from the backend.
 */

export const siteConfig = ref<SiteConfig>({
  title: 'SudoBlog',
  username: 'visitor',
  hostname: 'sudoblog',
  avatar: '',
  name: '',
  bio: '',
  beian: '',
  twikooEnvId: '',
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
        title: data.site.title || 'SudoBlog',
        username: data.site.username || 'visitor',
        hostname: data.site.hostname || 'sudoblog',
        avatar: data.site.avatar || '',
        name: data.site.name || '',
        bio: data.site.bio || '',
        bioEn: data.site.bioEn || '',
        beian: data.site.beian || '',
        twikooEnvId: data.site.twikooEnvId || '',
        githubUsername: data.site.githubUsername || '',
      }

      // Sync GitHub username to projects module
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
