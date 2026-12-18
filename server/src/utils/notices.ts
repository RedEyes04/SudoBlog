import fs from 'node:fs'
import path from 'node:path'

export const noticeFile = path.resolve(process.cwd(), '../data/notices.json')
export type Channels = { posts: boolean, diary: boolean, replies: boolean }
type Notice = {
  id: string
  updated: string
  title: string
  text: string
  link: string
  display: 'banner' | 'cat' | 'quiet'
  frequency: 'once' | 'daily' | 'visit'
  pinned: boolean
  published: boolean
  start: string
  end: string
  progress: number | null
}
type Settings = { channels: Channels, items: Notice[] }

function date(value: string) {
  return typeof value === 'string' && !!value && Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString() === value
}
function validLink(link: string) {
  if (typeof link !== 'string' || link.length > 1000 || /[\s\\\x00-\x1f]/.test(link)) return false
  if (!link || link.startsWith('#/') || /^\/(?!\/)/.test(link)) return true
  try {
    const url = new URL(link)
    return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password
  } catch { return false }
}

export function parseNotice(value: Notice): Notice {
  if (!value || typeof value.id !== 'string' || !/^[a-f0-9-]{36}$/.test(value.id) || !date(value.updated) ||
      typeof value.title !== 'string' || !value.title.trim() || value.title.length > 80 ||
      typeof value.text !== 'string' || value.text.length > 1000 || !validLink(value.link) ||
      !['banner','cat','quiet'].includes(value.display) || !['once','daily','visit'].includes(value.frequency) ||
      typeof value.pinned !== 'boolean' || typeof value.published !== 'boolean' ||
      (value.start !== '' && !date(value.start)) || (value.end !== '' && !date(value.end)) ||
      (value.end && value.start && value.end <= value.start) ||
      (value.progress !== null && (!Number.isInteger(value.progress) || value.progress < 0 || value.progress > 100))) {
    throw Error('Invalid announcement')
  }
  const { id, updated, title, text, link, display, frequency, pinned, published, start, end, progress } = value
  return { id, updated, title:title.trim(), text:text.trim(), link, display, frequency, pinned, published, start, end, progress }
}

export function parseChannels(value: Channels): Channels {
  if (!value || [value.posts, value.diary, value.replies].some(v => typeof v !== 'boolean')) throw Error('Invalid channels')
  return { posts:value.posts, diary:value.diary, replies:value.replies }
}
export function parseNotices(value: Settings): Settings {
  if (!Array.isArray(value?.items)) throw Error('Invalid announcements')
  const items = value.items.map(parseNotice)
  if (new Set(items.map(n => n.id)).size !== items.length) throw Error('Duplicate announcement')
  return { items, channels:parseChannels(value.channels) }
}
export function readNotices(): Settings {
  if (!fs.existsSync(noticeFile)) return { channels:{ posts:true, diary:true, replies:true }, items:[] }
  return parseNotices(JSON.parse(fs.readFileSync(noticeFile, 'utf8')))
}
export function saveNotices(value: Settings) {
  fs.mkdirSync(path.dirname(noticeFile), { recursive:true })
  fs.writeFileSync(noticeFile + '.tmp', JSON.stringify(value, null, 2), { mode:0o600 })
  fs.renameSync(noticeFile + '.tmp', noticeFile)
}
