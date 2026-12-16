import { Router } from 'express'

const router = Router()
const DAY = 86_400_000
const CACHE_TTL = 60 * 60 * 1000

// GitHub exposes intensity on each calendar cell and the yearly total in its heading.
// Use UTC for calendar arithmetic so DST and the server's timezone cannot shift days.
export function parseContributions(html: string) {
  const heading = html.match(/<h2\b[^>]*id="js-contribution-activity-description"[^>]*>\s*([\d,]+|No)\s+contributions?\b/i)
  const days = new Map<number, number>()
  for (const [cell] of html.matchAll(/<td\b[^>]*\bdata-date="[^"]+"[^>]*>/gi)) {
    const date = cell.match(/\bdata-date="(\d{4}-\d{2}-\d{2})"/)?.[1]
    const level = cell.match(/\bdata-level="([0-4])"/)?.[1]
    if (date && level && Number.isFinite(Date.parse(date))) days.set(Date.parse(date), Number(level))
  }
  if (!heading || !days.size) throw new Error('Unrecognized GitHub calendar')
  const first = Math.min(...days.keys())
  const start = first - new Date(first).getUTCDay() * DAY
  const weeks = Math.floor((Math.max(...days.keys()) - start) / DAY / 7) + 1
  if (weeks > 54) throw new Error('Unexpected calendar range')
  const contributions = Array.from({ length: 7 }, (_, day) =>
    Array.from({ length: weeks }, (_, week) => days.get(start + (7 * week + day) * DAY) ?? 0))
  return {
    contributions,
    totalContributions: Number(heading[1].replace(/,/g, '')) || 0,
    startDate: new Date(start).toISOString().slice(0, 10),
  }
}

const cache = new Map<string, { data: ReturnType<typeof parseContributions>, timestamp: number }>()

router.get('/contributions', async (req, res) => {
  const username = typeof req.query.username === 'string' ? req.query.username.trim().toLowerCase() : ''
  if (!/^[a-z0-9][a-z0-9-]{0,38}$/.test(username)) {
    res.status(400).json({ error: 'Invalid GitHub username' })
    return
  }
  const cached = cache.get(username)
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    res.json(cached.data)
    return
  }
  try {
    const response = await fetch('https://github.com/users/' + username + '/contributions', {
      headers: { 'Accept-Language': 'en' },
      signal: AbortSignal.timeout(8000),
    })
    if (!response.ok) throw new Error('GitHub returned ' + response.status)
    const data = parseContributions(await response.text())
    if (cache.size >= 100) cache.delete(cache.keys().next().value!)
    cache.set(username, { data, timestamp: Date.now() })
    res.json(data)
  } catch (err) {
    console.error('Error fetching GitHub contributions:', err)
    res.status(502).json({ error: 'Failed to fetch GitHub contributions' })
  }
})

export default router
