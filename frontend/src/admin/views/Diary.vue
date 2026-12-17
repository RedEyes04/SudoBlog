<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'
import { useMessage } from 'naive-ui'
import api from '../api'
import { tr } from '../i18n'
import DiarySprite from '../../components/DiarySprite.vue'
import type { DiaryEntry } from '../../types/diary'
import { diaryTitle, diaryUpdateKey } from '../../data/diary'

const message = useMessage()
const entries = ref<DiaryEntry[]>([])
const busy = ref(false)
const loading = ref(true)
const messengers = [
  { key: 'auto', label: 'Follow the sky' },
  { key: 'bird', label: 'Bird' },
  { key: 'plane', label: 'Plane' },
  { key: 'star', label: 'Shooting star' },
] as const

function blank(): DiaryEntry {
  const now = new Date()
  const date = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
  return { id: '', title: '', text: '', date, carrier: 'auto', published: false }
}
const form = ref(blank())
const original = ref({ ...form.value })
const dirty = computed(() => JSON.stringify(form.value) !== JSON.stringify(original.value))
const canSave = computed(() => !!form.value.text.trim() && !!form.value.date && !busy.value)

function confirmLeave() {
  return !busy.value && (!dirty.value || window.confirm(tr('Discard unsaved changes?')))
}
onBeforeRouteLeave(confirmLeave)

function edit(entry = blank()) {
  form.value = { ...entry }
  original.value = { ...entry }
}

function notifyHome() {
  try { localStorage.setItem(diaryUpdateKey, String(Date.now())) } catch { /* Refresh on focus */ }
}

async function save(published: boolean) {
  if (!canSave.value) return
  busy.value = true
  const body = { ...form.value, published }
  try {
    const { data } = body.id
      ? await api.put<DiaryEntry>('/diary/' + body.id, body)
      : await api.post<DiaryEntry>('/diary', body)
    const index = entries.value.findIndex(entry => entry.id === data.id)
    if (index < 0) entries.value.unshift(data)
    else entries.value[index] = data
    entries.value.sort((a, b) => b.date.localeCompare(a.date))
    edit()
    notifyHome()
    message.success(tr('Saved'))
  } catch { /* Keep the input for another attempt. */ }
  finally { busy.value = false }
}

async function remove(id: string) {
  if (busy.value || (form.value.id === id && !confirmLeave())) return
  busy.value = true
  try {
    await api.delete('/diary/' + id)
    entries.value = entries.value.filter(entry => entry.id !== id)
    if (form.value.id === id) edit()
    notifyHome()
  } catch { /* The API interceptor displays the error. */ }
  finally { busy.value = false }
}

onMounted(async () => {
  try {
    entries.value = (await api.get<DiaryEntry[]>('/diary/admin')).data
  } finally { loading.value = false }
})
</script>

<template>
  <div class="diary">
    <n-card class="composer">
      <header>
        <h2>{{ tr(form.id ? 'Edit diary entry' : 'New diary entry') }}</h2>
        <input v-model="form.date" type="date" :aria-label="tr('Diary date')" :disabled="busy" />
      </header>
      <p>{{ tr('Visitors see the title on the envelope before opening the entry.') }}</p>
      <n-input v-model:value="form.title" class="title" :maxlength="80" show-count
        :placeholder="tr('Diary title (defaults to the first line)')" :disabled="busy" />
      <n-input v-model:value="form.text" type="textarea" :rows="9" :maxlength="2000" show-count
        :placeholder="tr('Write a few words about today…')" :disabled="busy" />
      <h3>{{ tr('Messenger') }}</h3>
      <div class="choices">
        <button v-for="option in messengers" :key="option.key" :aria-pressed="form.carrier === option.key"
          :disabled="busy" @click="form.carrier = option.key">
          <span v-if="option.key === 'auto'" class="sky" aria-hidden="true">☀ · ☾</span>
          <DiarySprite v-else :kind="option.key" />
          {{ tr(option.label) }}
        </button>
      </div>
      <n-space justify="end">
        <n-button v-if="form.id" :disabled="busy" @click="confirmLeave() && edit()">{{ tr('Cancel') }}</n-button>
        <n-button :disabled="!canSave" @click="save(false)">{{ tr(form.published ? 'Move to drafts' : 'Save draft') }}</n-button>
        <n-button type="primary" :disabled="!canSave" @click="save(true)">{{ tr(form.published ? 'Update entry' : 'Publish') }}</n-button>
      </n-space>
    </n-card>
    <n-card :title="tr('All entries') + ' · ' + entries.length">
      <n-spin v-if="loading" />
      <n-empty v-else-if="!entries.length" :description="tr('No entries yet')" />
      <article v-for="entry in entries" :key="entry.id" :class="{ selected: entry.id === form.id }">
        <header>
          <time>{{ entry.date }}</time>
          <n-tag :type="entry.published ? 'success' : 'default'" size="small">{{ tr(entry.published ? 'Published' : 'Draft') }}</n-tag>
        </header>
        <h3>{{ diaryTitle(entry) }}</h3>
        <div class="excerpt">{{ entry.text }}</div>
        <n-space justify="end">
          <n-button size="small" :disabled="busy" @click="confirmLeave() && edit(entry)">{{ tr('Edit') }}</n-button>
          <n-popconfirm @positive-click="remove(entry.id)">
            <template #trigger><n-button size="small" type="error" quaternary :disabled="busy">{{ tr('Delete') }}</n-button></template>
            {{ tr('Delete this diary entry?') }}
          </n-popconfirm>
        </n-space>
      </article>
    </n-card>
  </div>
</template>

<style scoped>
.diary { display:grid; grid-template-columns: minmax(0, 1.3fr) minmax(0,1fr); gap:20px; align-items:start; max-width:1220px }
header { display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap }
h2 { font-size:19px }
h3 { font-size:14px; margin-top:16px; overflow-wrap:anywhere }
.title { margin-bottom:12px }
p, time { color:#acbbd9; font-size:13px }
p { margin:10px 0 18px }
input { font:inherit; color-scheme:dark; border:1px solid #394668; color:#d5e0f8; padding:5px 10px; background:#10172c; border-radius:6px }
.choices { display:grid; grid-template-columns:repeat(4,1fr); gap:8px; margin:10px 0 24px }
.choices button { background:#0e162b; border:1px solid #334163; color:#c1cce7; font:inherit; font-size:12px; cursor:pointer; padding:10px 2px; border-radius:7px }
.choices button[aria-pressed=true] { border-color:#71f3d9; color:#71f3d9; background:#71f3d910 }
.airmail,.sky { display:block; width:66px; height:36px; margin:0 auto 6px }
.sky { font:20px/36px var(--font); color:#ffcd8b }
article { padding:14px 0; border-top:1px solid #293556 }
article.selected { border-color:#71f3d9 }
.excerpt { margin:10px 0; overflow-wrap:anywhere; white-space:pre-wrap; display:-webkit-box; -webkit-line-clamp:3; -webkit-box-orient:vertical; overflow:hidden }
@media(max-width:1050px) { .diary { grid-template-columns:minmax(0,1fr) } }
@media(max-width:480px) { .choices { grid-template-columns:repeat(2,1fr) } }
</style>
