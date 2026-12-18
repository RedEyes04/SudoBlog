<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'
import { useMessage } from 'naive-ui'
import api from '../api'
import { tr } from '../i18n'
import BroadcastIcon from '../../components/BroadcastIcon.vue'
import type { Channels, Notice } from '../../composables/notifications'

const route = '/notifications/admin'
const message = useMessage()
const channels = ref<Channels>()
const items = ref<Notice[]>([])
const busy = ref(false)
const now = ref(Date.now())
const options = { posts:'New posts', diary:'New diary entries', replies:'Comment replies' }
const display = { cat:'Homepage cat', banner:'Top banner', quiet:'Inbox only' }
const frequencies = { once:'Once per version', daily:'Once a day', visit:'Every visit' }
const blank = (): Notice => ({
  title:'', text:'', id:'', updated:'', start:'', end:'', display:'cat', frequency:'once',
  progress:null, link:'', published:false, pinned:false,
})
const form = ref(blank())
const original = ref(JSON.stringify(form.value))
const dirty = computed(() => JSON.stringify(form.value)!==original.value)
const invalid = computed(() => !!(form.value.start && form.value.end && form.value.start >= form.value.end))
const scheduled = computed(() => Date.parse(form.value.start)>now.value)
const confirmEdit = () => !busy.value && (!dirty.value || window.confirm(tr('Discard unsaved changes?')))
onBeforeRouteLeave(confirmEdit)

function local(value:string) {
  if (!value) return ''
  const d = new Date(value)
  return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16)
}
function date(field:'start'|'end', e:Event) {
  const value = (e.target as HTMLInputElement).value
  form.value[field] = value ? new Date(value).toISOString() : ''
}
function status(n:Notice) {
  if (!n.published) return 'Draft'
  if (Date.parse(n.start)>now.value) return 'Scheduled'
  if (Date.parse(n.end)<=now.value) return 'Expired'
  return 'Published'
}
function edit(item = blank()) {
  form.value = { ...item }
  original.value = JSON.stringify(form.value)
}
function changed() {
  try { localStorage.setItem('sudo-feed-changed',String(Date.now())) } catch { /* refresh on focus */ }
  message.success(tr('Saved'))
}
async function run(task:()=>Promise<void>) {
  if (busy.value) return
  busy.value = true
  try { await task() } catch { /* API errors are shown by the interceptor */ }
  finally { busy.value = false }
}
function load() {
  return run(async()=>{
    const {data} = await api.get(route)
    items.value = data.items
    channels.value = data.channels
  })
}
function toggle(key:keyof Channels, value:boolean) {
  run(async()=>{
    channels.value = (await api.put(route+'/channels',{...channels.value,[key]:value})).data
    changed()
  })
}
function save(published:boolean) {
  if (invalid.value || !form.value.title.trim()) return
  run(async()=>{
    const {data} = await api.post<Notice>(route,{...form.value,link:form.value.link.trim(),published})
    items.value = [data,...items.value.filter(n=>n.id!==data.id)]
    edit()
    changed()
  })
}
function remove(id:string) {
  run(async()=>{
    await api.delete(route+'/'+id)
    items.value = items.value.filter(n=>n.id!==id)
    if (form.value.id===id) edit()
    changed()
  })
}
let timer:number
onMounted(() => {
  void load()
  timer = window.setInterval(()=>now.value=Date.now(),15000)
})
onUnmounted(()=>clearInterval(timer))
</script>

<template>
  <n-button v-if="!channels" :loading="busy" @click="load">{{tr('Reload')}}</n-button>
  <div v-else class="studio">
    <n-card class="composer">
      <h2>{{tr(form.id?'Edit announcement':'New announcement')}}</h2>
      <p>{{tr('Keep announcements short. Visitors can reopen them from the speaker in the terminal.')}}</p>
      <div class="fields">
        <n-input v-model:value="form.title" :disabled="busy" :placeholder="tr('Announcement title')" :maxlength="80" show-count />
        <n-input v-model:value="form.text" type="textarea" :disabled="busy" :rows="4" :maxlength="1000" show-count :placeholder="tr('Message (optional)')" />
        <n-input v-model:value="form.link" :disabled="busy" :maxlength="1000" :placeholder="tr('Optional link · #/posts or https://…')" />
        <div class="modes">
          <button v-for="(label,key) in display" :key="key" :disabled="busy" :aria-pressed="form.display===key" @click="form.display=key">{{tr(label)}}</button>
        </div>
        <n-select v-if="form.display!=='quiet'" v-model:value="form.frequency" :disabled="busy"
          :options="Object.entries(frequencies).map(([value,label])=>({value,label:tr(label)}))"/>
        <n-space>
          <n-checkbox v-model:checked="form.pinned" :disabled="busy">{{tr('Pin announcement')}}</n-checkbox>
          <n-checkbox :checked="form.progress!==null" :disabled="busy" @update:checked="form.progress=$event?0:null">{{tr('Progress bar')}}</n-checkbox>
        </n-space>
        <label v-if="form.progress!==null" class="range">
          <input v-model.number="form.progress" :aria-label="tr('Progress bar')" type="range" min="0" max="100" :disabled="busy" />
          {{form.progress}}%
        </label>
        <div class="dates">
          <label v-for="field of (['start','end'] as const)" :key="field">
            {{tr(field==='start'?'Start (now if blank)':'End (optional)')}}
            <input type="datetime-local" :disabled="busy" :value="local(form[field])" @input="date(field,$event)" />
          </label>
        </div>
        <n-alert v-if="invalid" type="warning">{{tr('End must be after start.')}}</n-alert>
        <n-space justify="end">
          <n-button v-if="form.id || dirty" :disabled="busy" @click="confirmEdit() && edit()">{{tr('Cancel')}}</n-button>
          <n-button :disabled="busy || invalid || !form.title.trim()" @click="save(false)">{{tr(form.published?'Move to drafts':'Save draft')}}</n-button>
          <n-button type="primary" :disabled="busy || invalid || !form.title.trim() || Date.parse(form.end)<=now" @click="save(true)">
            {{tr(scheduled?'Schedule':form.published?'Update':'Publish')}}
          </n-button>
        </n-space>
      </div>
    </n-card>
    <div class="side">
      <div class="preview">
        <BroadcastIcon/>
        <div><small>SUDO FM / {{tr(display[form.display])}}</small>
          <h3>{{form.title || tr('Announcement title')}}</h3>
          <div class="copy">{{form.text}}</div>
          <div v-if="form.progress!==null" class="range"><progress :value="form.progress" max="100"></progress>{{form.progress}}%</div>
          <small v-if="form.link">{{form.link}} ↗</small>
        </div>
      </div>
      <n-card :title="tr('Automatic notifications')">
        <label class="toggle" v-for="(label,key) in options" :key="key">
          {{tr(label)}} <n-switch :value="channels[key]" :disabled="busy" :aria-label="tr(label)" @update:value="toggle(key,$event)" />
        </label>
        <p>{{tr('Only direct replies appear on the original browser. Manage email in Comments.')}}</p>
      </n-card>
    </div>
    <n-card class="all" :title="tr('Announcements')+' · '+items.length">
      <n-empty v-if="!items.length" :description="tr('No announcements yet')" />
      <article v-for="item in items" :key="item.id">
        <div><h3>{{item.pinned?'★ ':''}}{{item.title}}</h3>
          <small>{{tr(display[item.display])}} · {{local(item.start || item.updated).replace('T',' ')}} {{item.end?' → '+local(item.end).replace('T',' '):''}}</small>
        </div>
        <n-space align="center">
          <n-tag size="small" :type="status(item)==='Published'?'success':status(item)==='Scheduled'?'info':'default'">{{tr(status(item))}}</n-tag>
          <n-button size="small" :disabled="busy" @click="confirmEdit() && edit(item)">{{tr('Edit')}}</n-button>
          <n-popconfirm @positive-click="remove(item.id)">
            <template #trigger><n-button size="small" type="error" quaternary :disabled="busy">{{tr('Delete')}}</n-button></template>
            {{tr('Delete this item?')}}
          </n-popconfirm>
        </n-space>
      </article>
    </n-card>
  </div>
</template>

<style scoped>
.studio { display:grid; grid-template-columns:minmax(0,1.4fr) minmax(0,1fr); align-items:start; max-width:1180px; gap:18px }
.side,.fields { display:grid; grid-template-columns:minmax(0,1fr); gap:15px }
.all { grid-column:1/-1 }
h2 { font-size:19px }
h3 { font-size:15px; overflow-wrap:anywhere }
p,small,.dates { font-size:13px; color:#acbbd9 }
p { margin:8px 0 16px }
.modes,.dates { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:8px }
.dates { grid-template-columns:repeat(2,minmax(0,1fr)) }
.dates input,.modes button { font:inherit; font-size:13px; color-scheme:dark; border:1px solid #334163; background:#0b1227; color:#c7d6f6; border-radius:6px; padding:9px; width:100%; min-width:0 }
.modes button { cursor:pointer }
.modes [aria-pressed=true] { color:#71f3d9; border-color:#71f3d9; background:#71f3d90e }
.dates input { margin-top:6px }
.preview { display:flex; align-items:flex-start; gap:14px; padding:22px; border:1px solid #55507e; border-radius:10px; background:linear-gradient(120deg,#111d39,#2c234e); box-shadow:0 4px #05081a }
.preview svg { width:38px; flex:none }
.preview small { font:12px/1.7 var(--font); color:#84eedc; overflow-wrap:anywhere }
.preview>div { min-width:0; flex:1 }
.preview h3 { margin:7px 0; color:#fff1d0 }
.copy { max-height:112px; white-space:pre-wrap; overflow-wrap:anywhere; overflow:auto }
.range,article,.toggle { display:flex; justify-content:space-between; align-items:center; gap:12px; margin-top:10px }
.range input,progress { flex:1; accent-color:#71f3d9; min-width:0; width:0 }
.toggle { margin:0 0 15px }
article { border-top:1px solid #293556; padding:15px 0 4px; flex-wrap:wrap }
@media(max-width:1050px) { .studio { grid-template-columns:minmax(0,1fr) } }
@media(max-width:550px) { .dates,.modes { grid-template-columns:minmax(0,1fr) } }
</style>
