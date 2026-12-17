export const destinations = {
  home: { label: 'Home', cmd: 'banner' },
  'posts-list': { label: 'Posts', cmd: 'cd posts' },
  diary: { label: 'Diary', cmd: 'diary' },
  projects: { label: 'Projects', cmd: 'project' },
  gear: { label: 'Gear', cmd: 'gear' },
  friends: { label: 'Friends', cmd: 'vim friends.md' },
  about: { label: 'About', cmd: 'vim about.md' },
  guestbook: { label: 'Guestbook', cmd: 'guestbook' },
}

type Destination = keyof typeof destinations
export interface DisplaySettings {
  navMode: 'auto' | 'fixed' | 'hidden'
  navBrand: string
  navHint: boolean
  navItems: { mode: Destination, label: string, visible: boolean }[]
  homeTitle: string
  pageTitleTemplate: string
  favicon: string
}

export function displaySettings(site: Partial<DisplaySettings> = {}): DisplaySettings {
  const remaining = new Set(Object.keys(destinations) as Destination[])
  const navItems: DisplaySettings['navItems'] = []
  for (const item of site.navItems || []) {
    if (remaining.delete(item.mode)) navItems.push({ ...item })
  }
  for (const mode of remaining) {
    const afterPosts = navItems.findIndex(item => item.mode === 'posts-list') + 1
    const index = mode === 'diary' && afterPosts ? afterPosts : navItems.length
    navItems.splice(index, 0, { mode, label: '', visible: mode !== 'guestbook' })
  }
  return {
    navItems, navMode: site.navMode || 'auto', navBrand: site.navBrand || '',
    navHint: site.navHint ?? true, homeTitle: site.homeTitle || '',
    pageTitleTemplate: site.pageTitleTemplate || '', favicon: site.favicon || '',
  }
}

export function tabTitle(site: DisplaySettings & { title: string }, page?: string) {
  const title = site.title || 'SudoBlog'
  if (!page) return site.homeTitle.trim() || title
  return (site.pageTitleTemplate.trim() || '{page} · {site}')
    .replace(/\{(page|site)\}/g, (_, key) => key === 'page' ? page : title)
}
