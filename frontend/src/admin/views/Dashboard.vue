<script setup lang="ts">
import { tr } from '../i18n'
import { computed, onMounted, ref } from 'vue'
import { useMessage } from 'naive-ui'
import { usePostsStore } from '../stores/posts'
import api from '../api'

interface Day {date:string,visitors:number,views:number}
const posts = usePostsStore()
const message = useMessage()
const days = ref<Day[]>([])
const popular = ref<{slug:string,views:number}[]>([])
const max = computed(() => Math.max(1,...days.value.map(d => d.views)))
const today = computed(() => days.value[days.value.length-1])
const ranking = computed(() => popular.value.flatMap(p => {
  const current = posts.publishedPosts.find(a => a.id===p.slug)
  return current ? [{...current,views:p.views}] : []
}).slice(0,5))
const file = ref<HTMLInputElement>()
const busy = ref(false)
onMounted(async () => {
  await posts.fetchPosts()
  const {data} = await api.get('/insights')
  days.value = data.days
  popular.value = data.popular
})
async function download() {
  busy.value = true
  try {
    const {data} = await api.get('/archive',{responseType:'blob',timeout:60000})
    const link = document.createElement('a')
    link.href = URL.createObjectURL(data)
    link.download = 'sudoblog-'+new Date().toISOString().slice(0,10)+'.json'
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),30000)
  } finally { busy.value = false }
}
async function restore() {
  const selected = file.value?.files?.[0]
  if (!selected || !file.value) return
  file.value.value = ''
  if (selected.size > 100*1024*1024) return message.error(tr('Maximum import size is 100 MiB.'))
  let backup
  try { backup = JSON.parse(await selected.text()) } catch { return message.error(tr('Invalid JSON file.')) }
  if (backup?.format !== 'sudoblog/1') return message.error(tr('Unknown backup format.'))
  const diaryNotice = backup.diary ? '\n' + tr('This backup will replace the diary, including drafts.') : ''
  if (!confirm(tr('Restore ')+backup.posts?.length+tr(' posts and ')+backup.images?.length+tr(' images? Matching files, public settings, friends and projects will be overwritten. Other posts and images will stay. Export your current backup first.') + diaryNotice)) return
  busy.value = true
  try {
    const {data} = await api.post('/archive',backup,{timeout:90000})
    message.success(tr('Restored ')+data.files+tr(' files.'))
    await posts.fetchPosts()
  } finally { busy.value = false }
}
</script>

<template>
  <main>
    <header><div><small>{{ tr('TERMINAL / 01') }}</small><h2>{{ tr('Site overview') }}</h2></div>
      <n-space><n-button @click="$router.push('/posts')">{{ tr('All posts') }}</n-button>
        <n-button type="primary" @click="$router.push('/editor')">{{ tr('+ New post') }}</n-button></n-space>
    </header>
    <section class="stats">
      <div v-for="(n,label) in {[tr('Visitors today')]:today?.visitors,[tr('Views today')]:today?.views,[tr('Published')]:posts.publishedPosts.length,[tr('Drafts')]:posts.draftPosts.length}" :key="label">
        <span>{{ label }}</span><b>{{n ?? '—'}}</b>
      </div>
    </section>
    <section class="grid">
      <n-card :title="tr('Traffic · 14 days')" size="small">
        <small>{{ tr('■ Views') }} <em>{{ tr('■ Visitors') }}</em> · UTC</small>
        <div class="chart">
          <div v-for="d in days" :key="d.date" :title="d.date+' · '+d.views+tr(' views · ')+d.visitors+tr(' visitors')">
            <strong>{{ d.views || '' }}</strong>
            <i :style="{height:d.views/max*115+'px'}"><u :style="{height:d.visitors/max*115+'px'}"/></i>
            <span>{{d.date.slice(-2)}}</span>
          </div>
        </div>
      </n-card>
      <n-card :title="tr('Most read · All time')" size="small">
        <p v-if="!ranking.length">{{ tr('No article views yet.') }}</p>
        <router-link v-for="(p,i) in ranking" :key="p.id" :to="'/editor/'+encodeURIComponent(p.id)">
          <small>0{{i+1}}</small><span>{{p.title}}</span><b>{{p.views}}</b>
        </router-link>
      </n-card>
    </section>
    <n-card :title="tr('Recent posts')" size="small" v-if="posts.posts.length">
      <router-link v-for="p in posts.posts.slice(0,5)" :key="p.id" :to="'/editor/'+encodeURIComponent(p.id)">
        <span>{{p.title}}</span><small>{{p.date}}</small><n-tag size="small" :bordered="false" :type="p.status==='publish'?'success':'default'">{{p.status==='publish'?tr('Published'):tr('Draft')}}</n-tag>
      </router-link>
    </n-card>
    <n-card :title="tr('Content backup')" size="small">
      <p>{{ tr('Includes posts, uploaded images, public settings, projects, friends and diary entries (including drafts). Excludes credentials, mail settings, analytics and revision history. Import limit 100 MiB.') }}</p>
      <n-space><n-button :disabled="busy" @click="download">{{ tr('Export backup') }}</n-button>
        <n-button :disabled="busy" @click="file?.click()">{{ tr('Import backup') }}</n-button></n-space>
      <input ref="file" hidden type="file" accept=".json" @change="restore"/>
    </n-card>
  </main>
</template>

<style scoped>
main{max-width:1250px;margin:auto;display:grid;gap:18px;grid-template-columns:minmax(0,1fr)}
header,a{display:flex;justify-content:space-between;align-items:center;gap:12px}
header{flex-wrap:wrap}
small,b{color:#76edd6}
h2{font-size:24px;margin:0}
.stats,.grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}
.grid{grid-template-columns:minmax(0,1.4fr) minmax(0,1fr)}
.stats div{padding:16px 20px;background:linear-gradient(115deg,#14253c,#131a32);border:1px solid #283759;border-radius:8px;color:#b5c2e4}
.stats b{display:block;font-size:30px;font-family:var(--font)}
.stats div:nth-child(even) b,em{color:#c6afff;font-style:normal}
a{color:#dce3f9;text-decoration:none;padding:10px 0;border-top:1px solid #25314b}
a:hover{color:#71f3d9}
a span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1}
p{margin-bottom:16px;color:#a7b7d6}
.chart{display:flex;height:170px;gap:2%;align-items:end;justify-content:space-evenly;text-align:center;font-size:11px}
.chart div{flex:1;color:#acb8d8}
i{display:block;background:#71f3d9;position:relative;margin:4px 0;border-radius:3px 3px 0 0}
u{position:absolute;bottom:0;left:0;width:100%;background:#b79bf3}
@media(max-width:960px){.grid{grid-template-columns:minmax(0,1fr)}.stats{grid-template-columns:repeat(2,1fr)}.stats div{padding:10px}.chart{gap:1px;font-size:10px}}
</style>
