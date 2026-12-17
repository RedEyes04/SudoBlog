import { computed, ref, watch } from 'vue'
import { friends } from '../data/friends'

export const weathers = ['clear','rain','snow','meteor'] as const
export const periods = ['auto','dawn','day','dusk','night'] as const
export type Panel = 'search' | 'weather' | 'music' | 'cat' | 'achievements' | 'passport'
export const panel = ref<Panel>()
export const hour = ref(new Date().getHours())
export const message = ref('')
let timer: number
export function toast(text: string) {
  message.value = text
  clearTimeout(timer)
  timer = window.setTimeout(() => message.value = '', 2900)
}
function stored<T>(key: string, initial: T) {
  const name = 'sudo-' + key
  const state = ref(initial)
  try {
    const value = JSON.parse(localStorage.getItem(name) || 'null')
    if (value !== null && typeof initial === typeof value && Array.isArray(value) === Array.isArray(initial)) state.value = value
  } catch { /* Storage unavailable */ }
  watch(state, value => {
    try { localStorage.setItem(name, JSON.stringify(value)) } catch { /* Session only */ }
  }, { deep: true, flush: 'sync' })
  return state
}
export const weather = stored<typeof weathers[number]>('weather','clear')
export const period = stored<typeof periods[number]>('period','auto')
export const light = computed(() => period.value !== 'auto' ? period.value :
  hour.value < 5 || hour.value >= 20 ? 'night' : hour.value < 8 ? 'dawn' : hour.value < 17 ? 'day' : 'dusk')
export const stamps = stored<Record<string,string>>('stamps',{})
export const badges = stored<string[]>('badges',[])
export const read = stored<string[]>('read',[])
export const starredLetters = stored<string[]>('starred-letters',[])
export const naps = stored('sleep',false)
export const hearts = stored('hearts',0)
export const track = stored('track',0)
export const volume = stored('volume',35)
export const catalog = {
  owl: ['Night owl','Visit between midnight and 5 am'],
  pet: ['Familiar face','Befriend the rooftop cat'],
  rail: ['Rail pass','Visit three different stations'],
  first: ['First edition','Finish an article'],
  books: ['Bookworm','Finish ten different articles'],
  voice: ['Hello, world','Send your first comment'],
  stars: ['Stargazer','Start a meteor shower'],
  lost: ['Wrong turn','Find the lost cat'],
}
export function award(id: keyof typeof catalog) {
  if (badges.value.includes(id)) return
  badges.value.push(id)
  toast('★ Unlocked · ' + catalog[id][0])
}
export const collected = computed(() => friends.value.filter(f => stamps.value['/' + f.id]).length)
export function visit(id:string) {
  const key = '/' + id
  if (stamps.value[key]) return
  stamps.value[key] = new Date().toLocaleDateString('en-CA')
  toast('✦ Passport stamped')
  if (collected.value >= 3) award('rail')
}
export function pet(action: string) {
  if (action === 'sleep' || action === 'wake') naps.value = action === 'sleep'
  else {
    naps.value = false
    hearts.value++
    toast(action === 'feed' ? 'A fish! Nom nom…' : 'Purrrrr… ♥')
    award('pet')
  }
}
export const views = ref<number>()
let visitId = 0
export async function record(slug?:string) {
  const id = ++visitId
  views.value = undefined
  try {
    const visitor = localStorage.getItem('sudo-visitor') || Array.from(crypto.getRandomValues(new Uint32Array(4)), n => n.toString(16).padStart(8,'0')).join('')
    localStorage.setItem('sudo-visitor',visitor)
    const response = await fetch('/api/insights',{ method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({visitor,slug}) })
    if (response.ok) {
      const data = await response.json()
      if (id === visitId) views.value = data.views
    }
  } catch { /* Reading works offline */ }
}
