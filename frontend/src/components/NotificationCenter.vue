<script setup lang="ts">
import { computed, onUnmounted, ref, watch, nextTick } from 'vue'
import { panel } from '../composables/world'
import { inboxOpen, useInbox, noticeKey, pageHash, replyTarget, updateKey, type Notice } from '../composables/notifications'
import BroadcastIcon from './BroadcastIcon.vue'

const props = defineProps<{ landing:boolean, starting:boolean, reading:string }>()
const { feed, loading, failed, counts, refresh, mark, unread, markAll } = useInbox()
const total = computed(() => counts.value.reduce((a,b)=>a+b,0))
const tabs = ['Notices','Updates','Replies']
const frequencies = ['88.8','98.6','106.4']
const channel = ref(0)
const dialog = ref<HTMLDialogElement>()
const list = ref<HTMLElement>()
const pin = ref('')
const popup = ref<Notice>()
let timeout:number
const shown = new Set<string>()
const date = (value:string) => new Date(value).toLocaleDateString('en-US',{month:'short',day:'numeric'})
const external = (link:string) => /^https?:/i.test(link)
const station = computed(() => feed.value.notices.slice().sort((a,b) => Number(b.id===pin.value)-Number(a.id===pin.value)))
watch([feed, () => props.reading], ([data,page]) => {
  const item = data.updates.find(u=>u.page===page)
  if (item && unread(updateKey(item))) mark(updateKey(item))
})

function dismiss() {
  clearTimeout(timeout)
  popup.value = undefined
}
function pause() { clearTimeout(timeout) }
function countdown() {
  clearTimeout(timeout)
  timeout = window.setTimeout(dismiss,8000)
}
watch([feed, () => props.landing, () => props.starting, panel, inboxOpen, failed], () => {
  if (props.starting || panel.value || inboxOpen.value || failed.value || document.querySelector('dialog[open]')) return dismiss()
  const day = new Date().toDateString()
  let last:Record<string,string> = {}
  try {
    last = JSON.parse(localStorage.getItem('sudo-broadcast-shown') || '{}') || {}
  } catch { /* session only */ }
  const options = feed.value.notices.filter(n => n.display==='banner' || (props.landing && n.display==='cat'))
  if (popup.value && options.some(n => noticeKey(n)===noticeKey(popup.value!))) return
  dismiss()
  const eligible = options.filter(n => {
    const key = noticeKey(n)
    if (shown.has(key)) return false
    if (n.frequency==='once') return !last[key] && unread(key)
    return n.frequency==='visit' || last[key]!==day
  })
  const n = eligible.find(item => item.display==='banner') || eligible[0]
  if (!n) return
  const key = noticeKey(n)
  try {
    const active = Object.fromEntries(feed.value.notices.map(item=>[noticeKey(item),last[noticeKey(item)]]))
    localStorage.setItem('sudo-broadcast-shown',JSON.stringify({...active,[key]:day}))
  } catch { /* session only */ }
  shown.add(key)
  popup.value = n
  countdown()
})
onUnmounted(dismiss)
function open(notice?:Notice) {
  if (notice) {
    pin.value = notice.id
    mark(noticeKey(notice))
  }
  inboxOpen.value = true
}
function close() { inboxOpen.value = false }
function go(page:string, key:string, id?:string) {
  mark(key)
  close()
  replyTarget.value = id ? {page,id} : undefined
  location.hash = pageHash(page)
}
watch(inboxOpen, async visible => {
  if (!visible) {
    pin.value = ''
    dialog.value?.close()
    return
  }
  channel.value = pin.value ? 0 : counts.value[2] ? 2 : counts.value[0] ? 0 :
    counts.value[1] || !feed.value.notices.length ? 1 : 0
  await nextTick()
  if (inboxOpen.value && !dialog.value?.open) dialog.value?.showModal()
  list.value?.scrollTo(0,0)
})
watch(channel, () => list.value?.scrollTo(0,0), {flush:'post'})
</script>

<template>
  <button class="tuner" aria-label="Notifications" aria-haspopup="dialog" :aria-expanded="inboxOpen"
    :title="'Notifications · '+total+' unread · inbox'" :class="{live:total}" @click="open()">
    <BroadcastIcon/><span v-if="total" class="count">{{ total>99?'99+':total }}</span>
  </button>
  <Transition name="receive">
    <aside v-if="popup" class="announcement" :class="popup.display" role="status"
      @mouseenter="pause" @mouseleave="countdown" @focusin="pause" @focusout="countdown">
      <button class="sneak" @click="open(popup)">
        <BroadcastIcon v-if="popup.display==='banner'"/>
        <span>
          <small>{{ popup.display==='cat'?'MISO / ON AIR':'SITE NOTICE' }}</small>
          <strong>{{ popup.title }}</strong>
          <span v-if="popup.text" class="brief">{{ popup.text }}</span>
          <span v-if="popup.progress!==null" class="progress"><i :style="{width:popup.progress+'%'}"></i><b>{{popup.progress}}%</b></span>
        </span>
      </button>
      <button class="close" aria-label="Dismiss announcement" @click="dismiss">×</button>
    </aside>
  </Transition>
  <dialog ref="dialog" aria-label="Notifications" @cancel.prevent="close" @click.self="close">
    <section>
      <header>
        <div class="night" aria-hidden="true">
          <span class="moon"></span>
          <svg viewBox="0 0 180 66" preserveAspectRatio="xMaxYMax meet" shape-rendering="crispEdges">
            <path fill="#d3e8ff" d="M72 9h2v2h-2zM56 27h1v1h-1zM94 16h1v1h-1zM154 10h1v1h-1zM176 24h2v2h-2zM145 29h1v1h-1zM40 15h1v1h-1zM67 39h2v1h-2z"/>
            <path fill="#956aba" d="M92 54V37h11v9h22v-9h9v7h6v-6h9v9h11V35h7v8h13v23H45V51h12v-6h5v6z"/>
            <path fill="#372f65" d="M0 63h42v-7h22V45h13v9h7V43h11v16h22V43h16v11h5V44h16v8h11V40h10v9h5v17H0z"/>
            <path fill="#191936" d="M0 66h180V54h-14v4h-12V46h-10v3h-6v9h-10v-5h-8v7H98v-9H88v-3h-8v11H60v-5H47v8H0z"/>
            <path fill="#ffc796" d="M67 48h2v2h-2zM67 53h2v2h-2zM72 53h2v2h-2zM83 51h2v2h-2zM91 55h2v2h-2zM141 52h2v2h-2zM149 49h2v2h-2zM149 54h2v2h-2zM171 44h2v2h-2zM168 49h2v2h-2z"/>
            <path stroke="#191938" stroke-width="2" fill="none" d="M100 65l9-35 9 35m-13-13 7-6h-6l7 6h-8l10 9h-12l10-9m-10-12h12m-6-22v22"/>
            <path fill="#f5acc3" d="M104 36h10v2h-10zM106 42h6v2h-6zM108 24h2v8h-2z"/>
            <g fill="none" stroke="#8efde5" class="signal"><circle cx="109" cy="17" r="7"/><circle cx="109" cy="17" r="13"/></g>
            <path fill="#ff809b" d="M107 15h4v4h-4z"/>
          </svg>
        </div>
        <div class="brand"><BroadcastIcon/> SUDO FM</div>
        <div class="freq">{{frequencies[channel]}} <small>MHz</small></div>
        <button class="close" aria-label="Close notifications" @click="close">×</button>
        <div class="dial"><i :style="{left:[8,51,92][channel]+'%'}"></i></div>
      </header>
      <nav aria-label="Channels">
        <button v-for="(tab,i) in tabs" :key="tab" :aria-pressed="channel===i" @click="channel=i">
          {{tab}}<b v-if="counts[i]">{{counts[i]}}</b>
        </button>
      </nav>
      <div ref="list" class="list">
        <p v-if="failed" role="alert">Signal lost. <button @click="refresh">Retry ↻</button></p>
        <p v-else-if="!feed.now && loading">Tuning in…</p>
        <template v-else-if="channel===0">
          <article v-for="n in station" :key="n.id" :class="{new:unread(noticeKey(n)),selected:pin===n.id}">
            <button class="row" @click="mark(noticeKey(n))">
              <BroadcastIcon/>
              <span><small>{{n.pinned?'★ PINNED':'BROADCAST'}} · {{date(n.start>n.updated?n.start:n.updated)}}</small>
                <strong>{{n.title}}</strong>
                <span v-if="n.text" class="copy">{{n.text}}</span>
                <span v-if="n.progress!==null" class="progress"><i :style="{width:n.progress+'%'}"></i><b>{{n.progress}}%</b></span>
              </span>
            </button>
            <a v-if="n.link" :href="n.link" :target="external(n.link)?'_blank':undefined" rel="noopener noreferrer"
              @click="mark(noticeKey(n));close()">Learn more {{external(n.link)?'↗':'→'}}</a>
          </article>
          <p v-if="!station.length">No announcements on air.</p>
        </template>
        <template v-else-if="channel===1">
          <button v-for="item in feed.updates" :key="item.page" class="row" :class="{new:unread(updateKey(item))}"
            @click="go(item.page, updateKey(item))">
            <BroadcastIcon :kind="item.page.startsWith('/diary/')?'diary':'post'"/>
            <span><small>{{item.page.startsWith('/diary/')?'DIARY':'POST'}} · {{date(item.created)}}</small>
            <strong>{{item.title}}</strong></span><em>→</em>
          </button>
          <p v-if="!feed.updates.length">No posts or letters yet.</p>
        </template>
        <template v-else>
          <button v-for="r in feed.replies" :key="r.id" class="row" :class="{new:unread(r.id)}" @click="go(r.page,r.id,r.id)">
            <BroadcastIcon kind="reply"/>
            <span><small>{{r.owner?'OWNER · ':''}}{{date(r.created)}} · {{r.page.split('/')[1]}}</small>
              <strong>{{r.name}} replied</strong><span class="copy">{{r.text}}</span></span><em>→</em>
          </button>
          <p v-if="!feed.replies.length">No replies yet.</p>
          <p class="device">Replies to comments you leave in this browser appear here.</p>
        </template>
      </div>
      <div class="actions">
        <button :disabled="loading" aria-label="Refresh notifications" @click="refresh">↻ {{loading?'Tuning…':'Refresh'}}</button>
        <button :disabled="!total" @click="markAll">✓ Mark all read</button>
      </div>
    </section>
  </dialog>
</template>

<style scoped>
button,dialog { font:inherit; color:inherit; background:none; border:0 }
button { cursor:pointer }
button:disabled { cursor:default; opacity:.55 }
button:not(:disabled):hover,a { color:var(--green) }
.tuner { position:relative; width:40px; height:40px; display:grid; place-items:center }
.tuner svg { width:24px; transition:transform .18s }
.tuner:hover svg { transform:rotate(-12deg) }
.live :deep(.waves),.signal { animation:radio 2.5s steps(4) infinite }
@keyframes radio { 50% { opacity:.28 } }
.count,nav b { font:bold 11px/16px var(--font); background:#ff94a9; color:#1c142c; min-width:16px; padding:0 3px; border-radius:8px }
.count { position:absolute; top:0; right:-1px; box-shadow:0 0 0 2px #0b1021 }
.announcement,dialog { background:#10162c; color:var(--fg); border:1px solid #586188; box-shadow:0 5px #08091c,0 14px 58px #01031ca8; font:14px/1.5 var(--font) }
.announcement { position:fixed; z-index:7; width:min(400px,93vw); top:68px; left:50%; translate:-50% 0; border-radius:10px; background:#141931f7 }
.announcement.cat { left:auto; right:20%; top:auto; bottom:43%; translate:none; width:clamp(220px,20vw,320px); background:#fff2d3; color:#291f3d; border:3px solid #382945; box-shadow:inset 0 -4px #efba99,0 4px #23162e }
.cat::before,.cat::after { content:''; position:absolute; top:100%; right:14px; border:13px solid transparent; border-top:17px solid #382945; border-right:0 }
.cat::after { top:calc(100% - 6px); right:17px; border-top-color:#efba99 }
.cat small,.cat button:hover { color:#924338 }
.cat .progress { background:#dcac96 }
.cat .progress i { background:#ba5769 }
.cat .progress b { color:#70313d }
.sneak,.row { display:flex; align-items:flex-start; width:100%; text-align:left; gap:13px; overflow-wrap:anywhere }
.sneak { padding:13px 34px 15px 18px }
.sneak>span,.row>span { flex:1; min-width:0 }
.sneak svg,.row svg { flex:none; width:28px; margin-top:3px }
small { display:block; font-size:11px; color:#91ded8; letter-spacing:.08em }
strong,.brief,.copy { display:block; margin-top:4px; white-space:pre-wrap }
.brief,.sneak strong { display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:2; overflow:hidden }
.progress { display:block; position:relative; margin:12px 46px 6px 0; height:8px; background:#343957 }
.progress i { display:block; height:100%; background:var(--green) }
.progress b { position:absolute; top:-5px; left:calc(100% + 8px); white-space:nowrap; font-size:12px; color:var(--green) }
.close { position:absolute; right:4px; top:2px; width:32px; height:32px; font-size:22px }
.receive-enter-active,.receive-leave-active { transition:transform .32s,opacity .26s }
.receive-enter-from,.receive-leave-to { transform:translateY(-15px); opacity:0 }
dialog { padding:0; margin:auto max(12px,5vw) max(84px,11dvh) auto; width:min(416px,94vw); max-width:calc(100vw - 24px); max-height:none; border-radius:12px; overflow:hidden }
dialog[open] { animation:tune .24s ease-out }
dialog::backdrop { background:#03061a85 }
@keyframes tune { from { opacity:0; transform:translateY(12px) } }
section { display:flex; flex-direction:column; max-height:min(640px,80dvh) }
header { position:relative; isolation:isolate; background:linear-gradient(135deg,#121c3c,#43356c); padding:19px 20px 10px; overflow:hidden }
.night { position:absolute; inset:0 0 18px; background:linear-gradient(110deg,#111932 16%,transparent 70%),linear-gradient(#181c46,#664686 67%,#ffa1a2); z-index:-1 }
.night svg { position:absolute; right:0; bottom:0; width:78%; height:100% }
.moon { position:absolute; top:23%; right:12%; width:31px; height:31px; background:#ffeac8; box-shadow:0 0 22px #ffc887ca; border-radius:50% }
.brand { display:flex; gap:10px; align-items:center; font-size:19px; font-weight:bold; letter-spacing:2px }
.brand svg { width:30px }
.freq { font-size:21px; color:#ffdda3; font-weight:bold; letter-spacing:1px; margin:4px 0 13px }
.freq small { display:inline; font-weight:normal; color:#ffdda3 }
.dial { height:10px; margin:0 -20px -10px; background:repeating-linear-gradient(to right,#a3a8d9 1px,transparent 1px 8px) left bottom/100% 5px no-repeat,repeating-linear-gradient(to right,#bbc3fa 1px,transparent 1px 40px),#0f1429 }
.dial i { position:relative; display:block; width:3px; height:13px; bottom:3px; background:#ff96aa; box-shadow:0 0 7px #ff6e99; transition:left .34s steps(10) }
nav,.actions { display:flex; justify-content:space-between; border-block:1px solid #303959; color:#b5c3e1 }
nav button { flex:1; display:flex; justify-content:center; align-items:center; gap:6px; padding:13px 0; font-size:13px; border-bottom:2px solid transparent }
nav b { color:#8affde; background:#21444e }
nav [aria-pressed=true] { color:var(--green); background:#71f3d90a; border-color:currentColor }
.list { min-height:min(155px,24dvh); overflow:auto; overscroll-behavior:contain; max-height:min(340px,45dvh); background:#0c1227; scrollbar-gutter:stable }
.row { padding:16px 20px; position:relative }
.list>.row,article { border-bottom:1px solid #232c48 }
.row:hover,article.selected { background:#181f3d }
.row small { color:#aeb6d5; text-transform:uppercase }
.new small { color:#8aecd9 }
.new { position:relative; background:#172139 }
.new::after { content:''; width:6px; height:6px; background:#74f9db; box-shadow:0 0 7px #68fad7; position:absolute; left:7px; top:24px }
.copy { color:#c3cce6; line-height:1.7 }
em { font:18px var(--font); color:var(--blue); align-self:center }
article a { display:inline-block; margin:0 18px 18px 61px; text-decoration:none }
p { text-align:center; margin:44px 16px 12px; color:var(--gray) }
.device { margin:18px 25px; font-size:12px }
.actions { border-bottom:0; padding:0 6px }
.actions button { padding:13px 12px; font-size:13px }
@media(max-width:760px) {
  .tuner { width:32px }
  .announcement.cat { right:32%; top:calc(var(--sky-height)*.57); bottom:auto; translate:0 -45%; width:min(300px,63vw) }
  .cat .brief { display:none }
  .cat .sneak { padding:8px 30px 12px 12px; font-size:13px }
  .cat::before,.cat::after { top:48%; left:100%; right:auto; border:10px solid transparent; border-left:13px solid #382945 }
  .cat::after { left:calc(100% - 5px); border-left-color:#fff2d3 }
  dialog { margin:auto auto max(12px,env(safe-area-inset-bottom)) }
  section { max-height:min(670px,90dvh) }
  .list { max-height:50dvh }
  nav button { font-size:12px; gap:3px }
}
@media(max-height:540px) {
  dialog { margin:auto }
  section { max-height:94dvh; overflow:auto }
  header { padding:8px 18px 10px }
  .freq { display:none }
  .brand { margin-bottom:10px; font-size:15px }
}
</style>
