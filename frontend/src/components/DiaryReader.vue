<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { diaryTitle, diaryUpdateKey, fetchDiary, messenger } from '../data/diary'
import { light, starredLetters, toast } from '../composables/world'
import { siteConfig } from '../data/config'
import type { DiaryEntry } from '../types/diary'
import DiarySky from './DiarySky.vue'
import DiarySprite from './DiarySprite.vue'
import DiaryStamp from './DiaryStamp.vue'
import CommentBoard from './CommentBoard.vue'

const props = defineProps<{ id: string }>()
const emit = defineEmits<{ title: [value: string] }>()
const root = ref<HTMLElement>()
const comments = ref<HTMLElement>()
const commentCount = ref<number>()
function showComments() {
  comments.value?.focus({preventScroll:true})
  comments.value?.scrollIntoView({behavior:document.querySelector('.terminal-shell.paused')?'auto':'smooth'})
}
const entries = ref<DiaryEntry[]>([])
const index = computed(() => entries.value.findIndex(item => item.id === props.id))
const entry = computed(() => entries.value[index.value])
const newer = computed(() => entries.value[index.value - 1])
const older = computed(() => entries.value[index.value + 1])
const loading = ref(true)
const failed = ref(false)
const starredOnly = ref(false)
const oldestFirst = ref(false)
let mailboxScroll = 0
const isStarred = (id: string) => starredLetters.value.includes(id)
const letters = computed(() => {
  const result = starredOnly.value ? entries.value.filter(item => isStarred(item.id)) : entries.value
  return oldestFirst.value ? [...result].reverse() : result
})
let request: AbortController | undefined

function star(id: string) {
  if (isStarred(id)) {
    starredLetters.value = starredLetters.value.filter(key => key !== id)
  } else {
    starredLetters.value.push(id)
  }
}

function randomLetter() {
  const item = letters.value[Math.floor(Math.random() * letters.value.length)]
  if (item) window.location.hash = '#/diary/' + item.id
}

async function share() {
  try {
    await navigator.clipboard.writeText(window.location.href)
    toast('Link copied')
  } catch {
    toast('Copy the address from your browser')
  }
}

async function load() {
  request?.abort()
  const controller = new AbortController()
  request = controller
  failed.value = false
  if (!entries.value.length) loading.value = true
  try {
    const result = await fetchDiary(controller.signal)
    if (!controller.signal.aborted) entries.value = result
  } catch {
    if (!controller.signal.aborted) failed.value = true
  } finally {
    if (!controller.signal.aborted) loading.value = false
  }
}

watch([entry, failed], () => emit('title', !failed.value && entry.value ? diaryTitle(entry.value) : ''))
watch(() => props.id, (_, previous) => {
  commentCount.value = undefined
  if (props.id && !entry.value) void load()
  if (!previous) mailboxScroll = root.value?.parentElement?.scrollTop ?? 0
})
watch(() => props.id, id => {
  root.value?.parentElement?.scrollTo(0, id ? 0 : mailboxScroll)
}, { flush: 'post' })
function refresh(event: StorageEvent) {
  if (event.key === diaryUpdateKey) void load()
}
onMounted(() => {
  void load()
  window.addEventListener('storage', refresh)
})
onUnmounted(() => {
  request?.abort()
  window.removeEventListener('storage', refresh)
})
</script>

<template>
  <div ref="root" class="diary" :class="{ reading: id }">
    <svg width="0" height="0" aria-hidden="true" class="symbols">
      <symbol id="diary-star" viewBox="0 0 20 20">
        <path d="M9 1h2v3h2v3h6v2h-2v2h-2v3h1v4h-3v-1h-2v-2H9v2H7v1H4v-4h1v-3H3V9H1V7h6V4h2Z" stroke="currentColor" stroke-linejoin="round" stroke-width="1.5"/>
      </symbol>
      <symbol id="diary-mail" viewBox="0 0 28 24">
        <path fill="#965365" d="M11 14h5v10h-5z"/>
        <path fill="#ffad90" d="M11 17h2v7h-2z"/>
        <path fill="#8495ef" d="M2 6h2V4h17v2h3v2h2v10H2z"/>
        <path fill="#bccbff" d="M2 8V6h2V4h17v2H6v2z"/>
        <path fill="#303064" d="M2 8h2V6h5v2h2v10H2z"/>
        <path fill="#f792a3" d="M15 1h9v5h-7v6h-2z"/>
        <path fill="#ffe6b0" d="M0 10h10v7H0z"/>
        <path fill="none" stroke="#e18264" d="m0 10 5 4 5-4"/>
      </symbol>
    </svg>
    <DiarySky :reading="!!id">
      <a v-if="id" href="#/diary" class="action">← All entries</a>
      <button v-else-if="letters.length && !failed" class="action" @click="randomLetter">
        <svg viewBox="0 0 18 18" fill="currentColor" aria-hidden="true">
          <path fill-rule="evenodd" d="M3 1h12v2h2v12h-2v2H3v-2H1V3h2zM4 4v2h2V4zm8 0v2h2V4zM8 8v2h2V8zm-4 4v2h2v-2zm8 0v2h2v-2z"/>
        </svg>
        {{ letters.length > 1 ? 'Random letter' : 'Open letter' }}
      </button>
    </DiarySky>
    <div class="desk">
      <p v-if="loading" class="status" role="status">Opening diary…</p>
      <p v-else-if="failed" class="status" role="alert">Could not load the diary. <button @click="load">Retry</button></p>
      <template v-else-if="id">
        <p v-if="!entry" class="status">This diary entry is unavailable.</p>
        <template v-else>
          <article :key="id" class="paper" :aria-label="diaryTitle(entry)">
            <DiaryStamp :id="id" />
            <div class="dateline">
              <DiarySprite :kind="messenger(entry, light)" />
              <time :datetime="entry.date">{{ entry.date.split('-').join(' / ') }}</time>
            </div>
            <h1 v-if="entry.title?.trim()">{{ entry.title }}</h1>
            <p>{{ entry.text }}</p>
            <div class="signature"><span>♥</span> {{ siteConfig.name || siteConfig.githubUsername || siteConfig.title }}</div>
            <div class="tools">
              <span class="number">Nº {{ String(entries.length-index).padStart(3,'0') }}</span>
              <button aria-label="Go to comments" @click="showComments">
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
                  <path d="M2 3h16v11H9l-5 4v-4H2zM5 7h10M5 10h6"/>
                </svg>
                <span class="tool-label">Comments</span>{{ commentCount }}
              </button>
              <button aria-label="Copy link" @click="share">
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                  <path d="M8 6H3v11h11v-5M7 13 17 3m-7 0h7v7"/>
                </svg>
                <span class="tool-label">Copy link</span>
              </button>
              <button class="favorite" :aria-pressed="isStarred(id)" aria-label="Star letter" @click="star(id)">
                <svg aria-hidden="true"><use href="#diary-star"/></svg>
              </button>
            </div>
          </article>
          <nav aria-label="Diary pages">
            <a v-if="newer" :href="'#/diary/' + newer.id">← Newer</a>
            <a v-if="older" class="older" :href="'#/diary/' + older.id">Older →</a>
          </nav>
          <section ref="comments" tabindex="-1" aria-label="Diary comments">
            <CommentBoard :key="entry.id" :page="'/diary/' + entry.id" class="replies" @count="commentCount=$event" />
          </section>
        </template>
      </template>
      <template v-else>
        <div class="toolbar">
          <h2>
            <svg aria-hidden="true"><use href="#diary-mail"/></svg>
            Mailbox <span>{{ String(letters.length).padStart(2,'0') }}</span>
          </h2>
          <button v-if="entries.length" class="filter" :aria-pressed="starredOnly" @click="starredOnly = !starredOnly">
            <svg aria-hidden="true"><use href="#diary-star"/></svg>Starred
          </button>
          <button v-if="entries.length > 1" class="sort" @click="oldestFirst = !oldestFirst">
            <svg viewBox="0 0 20 20" stroke="currentColor" stroke-width="1.8" fill="none" aria-hidden="true">
              <path d="M1 5h10M1 10h7M1 15h4"/>
              <path d="M15 3v13m-4-4 4 4 4-4" :transform="oldestFirst ? 'translate(0 20) scale(1 -1)' : ''"/>
            </svg>
            {{ oldestFirst ? 'Oldest' : 'Newest' }}<span>&nbsp;first</span>
          </button>
        </div>
        <div v-if="!letters.length" class="empty">
          <DiarySprite kind="bird" />
          <p>{{ entries.length ? 'No starred letters yet.' : 'No entries yet.' }}</p>
          <button v-if="entries.length" @click="starredOnly = false">View all letters →</button>
        </div>
        <ul v-else>
          <li v-for="(item,i) in letters" :key="item.id" class="paper" :style="{animationDelay:Math.min(i,5)*.05+'s'}">
            <a :href="'#/diary/' + item.id">
              <DiaryStamp :id="item.id" />
              <div class="dateline">
                <DiarySprite :kind="messenger(item, light, i)" />
                <time :datetime="item.date">{{ item.date.split('-').join(' / ') }}</time>
              </div>
              <h3>{{ diaryTitle(item) }}</h3>
              <div class="open">Open letter <span>→</span></div>
            </a>
            <button class="favorite" :aria-pressed="isStarred(item.id)" :aria-label="'Star letter · '+diaryTitle(item)"
              :title="isStarred(item.id) ? 'Remove star' : 'Star on this device'" @click="star(item.id)">
              <svg aria-hidden="true"><use href="#diary-star"/></svg>
            </button>
          </li>
        </ul>
      </template>
    </div>
  </div>
</template>

<style scoped>
.diary {
  --diary-width:min(1060px,87%);
  position:relative; min-height:100%; color:var(--fg); overflow-wrap:anywhere;
  background:radial-gradient(ellipse at 80% 38%,#2d215458,transparent 60%),
    radial-gradient(ellipse at 20% 28%,#172c5a55,transparent 55%),#090e21;
}
.diary::before {
  content:''; position:absolute; inset:0; pointer-events:none; opacity:.25;
  background:radial-gradient(#8797ec 1px,transparent 1px) 0 0/181px 135px,
    radial-gradient(#8797ec 1px,transparent 1px) 48px 45px/139px 99px;
}
.symbols { position:absolute }
button,a { cursor:pointer; background:none; border:0; font:inherit; color:inherit; text-decoration:none }
button,.action,h2,.dateline,.tools,.open,nav,.toolbar { display:flex; align-items:center }
button { gap:9px; min-height:40px; font-size:14px; color:#c2c9ea }
button svg { width:18px; height:18px; flex:none }
button:hover,nav a:hover,.status button,.empty button { color:var(--green) }
.action {
  gap:10px; padding:0 18px; height:43px; background:var(--green); color:#101738;
  font-size:14px; font-weight:bold; box-shadow:inset 0 3px #b5fff0,inset 0 -4px #419eac,0 4px #121634;
  border-radius:4px; transition:transform .2s;
}
.action:hover { background:#a2ffed; color:#0c182c; transform:translateY(-2px) }
.action:active { transform:translateY(2px) }
.action:hover svg { animation:roll .42s steps(8) }
.desk { position:relative; width:var(--diary-width); margin:auto; padding:clamp(24px,4vh,48px) 0 58px }
.toolbar { gap:28px; margin-bottom:22px }
h2 { gap:12px; margin-right:auto; font-size:clamp(19px,2vw,24px) }
h2 svg { width:34px; height:29px }
h2 span { font-size:13px; font-weight:normal; color:#c0b3ff; background:#29254d; padding:1px 8px; border-radius:4px }
.filter svg,.favorite svg { fill:transparent }
[aria-pressed=true] { color:var(--yellow) }
[aria-pressed=true] svg { fill:var(--yellow); color:var(--yellow); animation:pop .32s steps(6) }
.sort { gap:0 }
.sort svg { margin-right:9px }
ul { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:24px; list-style:none }
.paper {
  --stamp:89px; --inset:26px;
  position:relative; border:1px solid #4a4678; border-radius:7px;
  background:radial-gradient(ellipse at right top,#47357188,transparent 79%),#161b38;
  box-shadow:0 4px #080b1c, inset 0 -3px #1e2244;
  animation:arrive .4s ease-out backwards;
}
.paper::before {
  content:''; position:absolute; pointer-events:none; inset:0 0 auto; height:5px;
  background:repeating-linear-gradient(115deg,#fb93ac 0 13px,transparent 13px 24px,#80bafc 24px 37px,transparent 37px 48px);
  border-radius:6px 6px 0 0;
}
li { transition:transform .24s,border-color .24s }
li:nth-child(even) { background:radial-gradient(ellipse at right top,#22507188,transparent 79%),#121e39; border-color:#354f74 }
li:hover, li:focus-within { transform:translateY(-4px); border-color:var(--green) }
li a { display:flex; flex-direction:column; height:100%; padding:var(--inset) var(--inset) 0 }
li a:hover { color:inherit }
.dateline { gap:9px; font-size:14px; color:#ffc792; letter-spacing:.03em }
.dateline .airmail { width:46px; margin-left:-3px }
h3,article h1 { font-size:clamp(18px,1.55vw,22px); line-height:1.5; text-wrap:pretty; padding-right:calc(var(--stamp) + 16px) }
h3 { margin:16px 0 23px; min-height:2.6em }
.open,.tools { margin-top:auto; height:56px; border-top:1px dashed #51547a; gap:11px; color:var(--green); font-size:14px }
.open span { font-size:20px; transition:transform .2s }
li a:hover .open span { transform:translateX(6px) }
.favorite { width:44px; height:44px; justify-content:center; margin-right:-10px }
li .favorite { position:absolute; right:var(--inset); bottom:6px }
.favorite svg { width:20px; height:20px }
.empty,.status { text-align:center; padding:40px 0; color:var(--gray) }
.empty .airmail { width:110px; margin:0 auto 12px }
.empty button,.status button { margin:8px auto }
.reading .desk { max-width:850px; padding-top:24px }
article { padding:var(--inset) calc(var(--inset)*1.45) 0 }
article.paper { --inset:clamp(26px,3vw,36px); --stamp:100px }
article h1 { margin:18px 0 0; font-size:clamp(25px,3vw,36px) }
article p {
  white-space:pre-wrap; min-height:144px; font-size:clamp(16px,1.5vw,18px); line-height:36px;
  background:repeating-linear-gradient(transparent 0 35px,#8f9ed535 35px 36px);
  margin-top:26px; color:#e1e6ff;
}
.postage + .dateline + p { margin-top:85px }
.signature { margin:16px 0 20px; text-align:right; color:#baa4ff; font-weight:bold }
.signature span { color:#ff87a4 }
.number { margin-right:auto; color:#a6afd6 }
nav { margin-top:20px; font-size:15px }
nav a { padding:10px 0; color:#c3afff }
.older { margin-left:auto }
.replies { border-top:1px dashed #51547a; padding-top:24px }
section { scroll-margin-top:24px }
.tools button { padding:0 6px }
.replies :deep(form) { border-radius:7px; background:linear-gradient(135deg,#191d3c,#101730) }
.replies :deep(.bar strong b) { color:#ffbd95 }
@keyframes roll { to { transform:rotate(360deg) } }
@keyframes pop { 50% { transform:scale(1.32) rotate(15deg) } }
@keyframes arrive { from { transform:translateY(14px); opacity:0 } }
@media(max-width:1000px) {
  .diary { --diary-width:91% }
  .paper { --stamp:74px; --inset:20px }
  .dateline { font-size:13px }
  ul { gap:16px }
}
@media(max-width:760px) {
  .tool-label { display:none }
  .tools button { min-width:40px; justify-content:center }
  ul { grid-template-columns:1fr }
  .desk { padding:18px 0 38px }
  .toolbar { gap:16px; margin-bottom:14px }
  .action { font-size:12px; gap:6px; height:36px; padding:0 12px }
  .action svg { width:15px }
  h2 { gap:7px; font-size:17px }
  h2 svg { width:26px; height:23px }
  h2 span { font-size:11px; padding:1px 5px }
  .toolbar button { font-size:12px; gap:5px }
  .toolbar button svg { width:15px; margin:0 }
  .sort span { display:none }
  .dateline { font-size:12px; gap:6px }
  .dateline .airmail { width:37px }
  .open { height:48px; font-size:13px }
  li .favorite { bottom:2px }
  h3 { margin:13px 0 16px; font-size:17px }
  article.paper { --inset:20px; --stamp:70px; padding:24px 20px 0 }
  article p { margin-top:24px }
  article h1 { font-size:21px }
  .postage + .dateline + p { margin-top:52px }
}
@media(max-width:360px) {
  .toolbar { gap:10px }
  h2 svg { display:none }
  .paper { --inset:16px; --stamp:61px }
  .dateline { font-size:11px }
}
</style>
