<script setup lang="ts">
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { panel, light, period, periods, weather, weathers, message, award, badges, catalog, read, naps, pet, hearts, stamps, collected, track, volume, visit } from '../composables/world'
import { tapes, playing, toggleMusic, changeTrack, toggleAmbient, ambient, dispose } from '../composables/radio'
import { friends } from '../data/friends'
import { posts, searchPosts } from '../data/posts'
import PixelCat from './PixelCat.vue'
import { inboxOpen } from '../composables/notifications'

const emit = defineEmits<{run:[cmd:string],open:[slug:string]}>()
const dialog = ref<HTMLDialogElement>()
const input = ref<HTMLInputElement>()
const tabs = ['search','weather','music','cat','passport','achievements'] as const
const words = ['cd posts','project','gear','diary','inbox','vim about.md','vim friends.md','guestbook','random','weather','music','cat','passport','achievements','neofetch','history','help','cd ~']
const query = ref('')
const index = ref(0)
const hits = ref(posts.value)
const pending = ref(false)
const error = ref(false)
const rows = computed(() => [
  ...words.filter(cmd => cmd.includes(query.value.trim().toLowerCase())).map(cmd => ({name:cmd,slug:''})),
  ...hits.value.map(p => ({name:p.title,slug:p.slug})),
])
watch(query,(q,_,cleanup) => {
  index.value = 0
  error.value = false
  pending.value = !!q.trim()
  hits.value = pending.value ? [] : posts.value
  if (!pending.value) return
  const controller = new AbortController()
  const timer = setTimeout(async () => {
    try {
      const result = await searchPosts(q.trim(),controller.signal)
      if (!controller.signal.aborted) hits.value = result
    } catch { if (!controller.signal.aborted) error.value = true }
    finally { if (!controller.signal.aborted) pending.value = false }
  },160)
  cleanup(() => { clearTimeout(timer); controller.abort() })
})
function move(n:number) {
  const count = rows.value.length
  if (!count) return
  index.value = (index.value+n+count)%count
  dialog.value?.querySelectorAll('.result')[index.value]?.scrollIntoView({block:'nearest'})
}
function choose(i:number) {
  const row = rows.value[i]
  if (!row) return
  panel.value = undefined
  if (row.slug) emit('open',row.slug)
  else emit('run',row.name)
}
function key(e:KeyboardEvent) {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    inboxOpen.value = false
    panel.value = panel.value === 'search' ? undefined : 'search'
  }
}
watch(panel,async page => {
  if (!page) { dialog.value?.close(); return }
  if (page === 'search') { query.value=''; index.value=0; hits.value=posts.value }
  await nextTick()
  if (!dialog.value?.open) dialog.value?.showModal()
  input.value?.focus()
})
watch(weather,w => { if(w==='meteor') award('stars') })
onMounted(() => window.addEventListener('keydown',key))
onUnmounted(() => { window.removeEventListener('keydown',key); dispose() })
</script>

<template>
  <button class="dock" title="Rooftop cat" aria-label="Rooftop cat" @click="panel='cat'"><PixelCat/></button>
  <button class="dock key" aria-label="Command palette" title="Command palette · Ctrl K" @click="panel='search'">
    <span v-if="playing">♫</span><svg v-else width="15" height="15" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M3 1h7v2h2v7h-2v2H3v-2H1V3h2zm1 2v1H3v5h1v1h5V9h1V4H9V3zm6 7h3v2h2v3h-3v-2h-2z"/></svg><small>K</small>
  </button>
  <div v-if="message && !panel" class="toast" role="status">{{ message }}</div>
  <dialog ref="dialog" aria-label="Terminal controls" @cancel.prevent="panel=undefined" @click.self="panel=undefined">
    <section>
      <header><b>✦ &nbsp;SUDO / {{ panel }}</b><button aria-label="Close" @click="panel=undefined">×</button></header>
      <nav><button v-for="t in tabs" :key="t" :aria-pressed="panel===t" @click="panel=t">{{ t }}</button></nav>
      <template v-if="panel==='search'">
        <input ref="input" v-model="query" type="search" placeholder="Search articles or commands…" aria-label="Search articles or commands"
          @keydown.down.prevent="move(1)" @keydown.up.prevent="move(-1)" @keydown.enter.prevent="!$event.isComposing && choose(index)"/>
        <div class="results">
          <button class="result" v-for="(row,i) in rows" :key="i" :aria-pressed="index===i" @click="choose(i)">
            <span>{{ row.slug ? '▤' : '$' }}</span>{{ row.name }} <small>{{ row.slug ? 'Read' : 'Run' }} ↵</small>
          </button>
          <p v-if="pending">Searching…</p><p v-else-if="error">Search unavailable</p><p v-else-if="!rows.length">No matches</p>
        </div>
        <footer>↑ ↓ Select · Enter Open · Esc Close <a href="/rss.xml" target="_blank">RSS ↗</a></footer>
      </template>
      <template v-if="panel==='weather'">
        <p>Local sky / {{ light }}</p>
        <nav><button v-for="v in periods" :key="v" :aria-pressed="period===v" @click="period=v">{{v}}</button></nav>
        <p>Weather</p>
        <nav><button v-for="v in weathers" :key="v" :aria-pressed="weather===v" @click="weather=v">{{v}}</button></nav>
      </template>
      <template v-if="panel==='music'">
        <div class="tape" :class="{ playing }"><b>0{{track+1}} / {{ tapes[track]?.title }}</b><div><i/><i/></div></div>
        <nav class="center"><button aria-label="Previous track" @click="changeTrack(-1)">◀◀</button>
          <button :aria-pressed="playing" @click="toggleMusic">{{ playing?'Pause':'Play' }}</button>
          <button aria-label="Next track" @click="changeTrack(1)">▶▶</button></nav>
      </template>
      <footer v-if="panel==='music'||panel==='weather'"><button :aria-pressed="ambient" @click="toggleAmbient">Ambience {{ambient?'on':'off'}}</button>
        <label>Vol <input v-model.number="volume" type="range" min="0" max="100"/></label>
      </footer>
      <template v-if="panel==='cat'">
        <div class="pet"><PixelCat :key="hearts"/><p>{{ naps?'Zzz…':'Miso · ♥ '+hearts }}</p></div>
        <nav class="center"><button @click="pet('pet')">Pet</button><button @click="pet('feed')">Feed fish</button>
          <button @click="pet(naps?'wake':'sleep')">{{ naps?'Wake':'Sleep' }}</button></nav>
      </template>
      <template v-if="panel==='passport'">
        <p>Rail passport · {{collected}} / {{friends.length}} visited</p>
        <div class="stamps">
          <a v-for="f in friends" :key="f.id" :class="{ink:stamps['/'+f.id]}" :href="f.url" target="_blank" rel="noopener noreferrer" @click="visit(f.id)" @auxclick.middle="visit(f.id)">
            <b>{{ f.name }} ↗</b><small>{{ stamps['/'+f.id] || 'Not visited' }}</small>
          </a>
        </div>
      </template>
      <template v-if="panel==='achievements'">
        <p>{{ badges.length }} / {{ Object.keys(catalog).length }} earned · {{read.length}} articles finished</p>
        <div v-for="(badge,id) in catalog" :key="id" class="badge" :class="{earned:badges.includes(id)}">
          <b>{{badges.includes(id)?'★':'☆'}} {{badge[0]}}</b><small>{{badge[1]}}</small>
        </div>
      </template>
      <p v-if="message" role="status">{{ message }}</p>
    </section>
  </dialog>
</template>

<style scoped>
button,input,dialog{color:inherit;font:inherit;border:none}
button{background:transparent;cursor:pointer;padding:.55em .68em}
button:hover,button:focus-visible,[aria-pressed=true]{color:var(--green);background:#233148}
.dock{width:40px;height:40px;padding:6px;display:flex;align-items:center;justify-content:center;gap:2px}
.key span{font-size:23px}
.key{font-size:16px;color:#94e8dc}
.toast,dialog{background:#10162c;color:#ccd4f1;border:1px solid #425071;box-shadow:0 12px 48px #02041788;font-size:14px}
.toast{position:fixed;bottom:6rem;right:5vw;padding:12px 18px;z-index:8}
dialog{margin:auto;padding:0;width:min(94vw,540px);max-height:80dvh}
dialog::backdrop{background:#05081bb0}
section{padding:clamp(14px,3vw,25px)}
header,footer,.badge{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
header{color:var(--green);text-transform:uppercase;letter-spacing:2px}
header button{font-size:22px;padding:.1em .4em}
nav{display:flex;gap:4px;flex-wrap:wrap;margin:14px 0}
nav button{border:1px solid #303b5a;font-size:13px}
.center{justify-content:center}
input[type=search]{width:100%;padding:14px;background:#080d20;outline-color:var(--green)}
.results{max-height:38dvh;overflow:auto;margin-top:10px}
.result{display:flex;gap:12px;text-align:left;width:100%;align-items:center;overflow-wrap:anywhere}
.result span,a,p[role=status]{color:var(--green)}
.result small{margin-left:auto;white-space:nowrap}
footer,.badge{border-top:1px solid #293451;padding-top:12px;margin-top:14px;color:var(--gray);font-size:13px}
input[type=range]{width:100px;accent-color:var(--green);vertical-align:middle}
.pet{text-align:center;margin:30px auto;color:#ffadbf}
.pet svg{width:112px;animation:pop .4s steps(4)}
@keyframes pop{40%{transform:translateY(-10px)}}
.tape{max-width:280px;margin:26px auto;background:linear-gradient(#ffd696 42%,#f2a592 42% 65%,#bd9ded 65%);color:#17162e;padding:12px 18px 22px;border:9px solid #363855;outline:2px solid #7776a3;border-radius:8px;box-shadow:0 6px #050817;transform:rotate(-3deg)}
.tape div{display:flex;justify-content:space-between;background:#16172d;margin:14px auto 0;border-radius:28px;padding:6px}
.tape i{width:38px;height:38px;border:7px dashed #d9ddfa;border-radius:50%;background:#464567;box-shadow:0 0 0 2px #d9ddfa}
.playing i{animation:spin 3s linear infinite}
@keyframes spin{to{transform:rotate(360deg)}}
.earned b{color:#ffd696}
.stamps{display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:13px}
.stamps a{display:grid;gap:6px;text-align:center;color:var(--gray);border:2px dashed;padding:15px 5px;text-decoration:none;overflow-wrap:anywhere}
.stamps .ink{color:#fa9dbd;border:4px double;transform:rotate(-3deg)}
@media(max-width:650px){.dock{width:32px;padding:3px}.key small{display:none}}
</style>
