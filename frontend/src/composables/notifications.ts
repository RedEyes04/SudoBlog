import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { diaryUpdateKey } from '../data/diary'

export type Notice = {
  id:string, updated:string, title:string, text:string, link:string, start:string, end:string,
  display:'cat'|'banner'|'quiet', frequency:'once'|'daily'|'visit', pinned:boolean, published:boolean,
  progress:number|null
}
export type Channels = { posts:boolean, diary:boolean, replies:boolean }
type Update = { page:string, title:string, created:string }
type Reply = { page:string, id:string, text:string, name:string, owner:boolean, created:string }
type Feed = { notices:Notice[], updates:Update[], replies:Reply[], now:string }
export const inboxOpen = ref(false)
export const replyTarget = ref<{page:string, id:string}>()
export const noticeKey = (n:Notice) => n.id + '@' + n.updated
export const updateKey = (u:Update) => u.page + '@' + u.created
export const pageHash = (page:string) => '#' + page.split('/').map(encodeURIComponent).join('/')

let sessionKey = ''
export function inboxHeaders(create = false):Record<string,string> {
  try { sessionKey = localStorage.getItem('sudo-inbox') || sessionKey } catch { /* session only */ }
  if (!/^[a-f0-9]{64}$/.test(sessionKey)) {
    if (!create) return {}
    sessionKey = Array.from(crypto.getRandomValues(new Uint8Array(32)), n => n.toString(16).padStart(2,'0')).join('')
    try { localStorage.setItem('sudo-inbox',sessionKey) } catch { /* session only */ }
  }
  return { 'X-Sudo-Inbox':sessionKey }
}

const key = 'sudo-notifications-read'
function history() {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || 'null')
    if (Array.isArray(saved)) return new Set<string>(saved)
  } catch { /* session only */ }
  return null
}
export function useInbox() {
  const feed = ref<Feed>({notices:[], updates:[], replies:[], now:''})
  const failed = ref(false)
  const loading = ref(false)
  const read = ref(history())
  const unread = (id:string) => !read.value?.has(id)
  const groups = computed(() => [
    feed.value.notices.map(noticeKey),feed.value.updates.map(updateKey),feed.value.replies.map(r=>r.id),
  ])
  const counts = computed(() => groups.value.map(items => items.filter(unread).length))
  function mark(...ids:string[]) {
    const known = new Set([...(read.value || []),...ids])
    const saved = [...known].slice(-600)
    read.value = new Set(saved)
    try { localStorage.setItem(key,JSON.stringify(saved)) } catch { /* session only */ }
  }
  function markAll() { mark(...groups.value.flat()) }

  let last:AbortController | undefined
  async function refresh() {
    if (document.hidden) return
    last?.abort()
    const request = new AbortController()
    last = request
    loading.value = true
    try {
      const res = await fetch('/api/notifications',{ cache:'no-store', headers:inboxHeaders(), signal:request.signal })
      if (!res.ok) throw Error()
      const data:Feed = await res.json()
      if (request.signal.aborted) return
      // Back catalog entries are still browsable without a wall of unread dots on first visit.
      if (!read.value) mark(...data.updates.filter(u=>Date.parse(data.now)-Date.parse(u.created)>86400000).map(updateKey))
      feed.value = data
      failed.value = false
    } catch {
      if (!request.signal.aborted) failed.value = true
    } finally {
      if (!request.signal.aborted) loading.value = false
    }
  }
  function changed(event:StorageEvent) {
    if (event.key === key) read.value = history()
    if ([diaryUpdateKey,'sudo-posts-updated','sudo-feed-changed','sudo-inbox'].includes(event.key || '')) void refresh()
  }
  let timer:number
  watch(inboxOpen, open => { if (open) void refresh() })
  onMounted(() => {
    void refresh()
    timer = window.setInterval(refresh,60000)
    window.addEventListener('storage',changed)
    window.addEventListener('focus',refresh)
    document.addEventListener('visibilitychange',refresh)
  })
  onUnmounted(() => {
    clearInterval(timer)
    last?.abort()
    window.removeEventListener('storage',changed)
    window.removeEventListener('focus',refresh)
    document.removeEventListener('visibilitychange',refresh)
  })
  return { feed, counts, failed, loading, refresh, unread, mark, markAll }
}
