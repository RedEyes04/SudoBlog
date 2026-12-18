<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import type { Post } from '../../types'
import { posts as all } from '../../data/posts'
import { read } from '../../composables/world'
import LibraryScene from '../LibraryScene.vue'

const props = defineProps<{posts:Post[], selectedIndex:number, query?:string}>()
const emit = defineEmits<{open:[slug:string],run:[cmd:string]}>()
const tags = computed(() => [...new Set(all.value.flatMap(p => p.tags || []))])
const hover = ref<number>()
const broken = ref(new Set<string>())
const current = computed(() => props.posts[hover.value ?? props.selectedIndex] ?? props.posts[0])
const shelf = (p?:Post) => !p ? '' : p.pinned ? 'Pinned' : p.date.slice(0,4) || 'Undated'
const search = ref(props.query || '')
const tones = ['#79e6ce','#bb9bf6','#fd9da3','#78bcfc']
function find(term:string) {
  emit('run',term.trim() ? 'search '+term.trim() : 'cd posts')
}
function randomPost() {
  const item=props.posts[Math.floor(Math.random()*props.posts.length)]
  if(item) emit('open',item.slug)
}
watch(() => props.selectedIndex, () => { hover.value=undefined })
</script>

<template>
  <section class="posts-list">
    <LibraryScene>
      <button v-if="posts.length" @click="randomPost">
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <path d="M1 5h4l10 10h4m-4-4 4 4-4 4M1 15h4L15 5h4m-4-4 4 4-4 4"/>
        </svg>{{ posts.length===1?'Read post':'Surprise me' }}
      </button>
      <a class="minor" href="/rss.xml" target="_blank" rel="noopener">RSS ↗</a>
    </LibraryScene>
    <div class="catalog">
      <header>
        <h2>
          <svg viewBox="0 0 30 23" shape-rendering="crispEdges" aria-hidden="true">
            <path fill="#ffc284" d="M0 22V3h6v19z"/><path fill="#f78294" d="M7 22V0h7v22z"/>
            <path fill="#96e9d7" d="M15 22V5h5v17z"/><path fill="#b9a8fb" d="M20 3h5v4h1v4h1v4h1v4h2v3h-6v-4h-1v-4h-1v-4h-1V6h-1z"/>
            <path fill="#fff4cb" d="M1 5h4v2H1zm7-3h5v2H8zm8 6h3v2h-3zM1 18h4v1H1zm7 0h5v1H8zm8 0h3v1h-3z"/>
          </svg>
          Bookshelf <small>{{ String(posts.length).padStart(2,'0') }}</small>
        </h2>
        <form role="search" @submit.prevent="find(search)" @keydown.stop>
          <input type="search" v-model="search" placeholder="Search…" aria-label="Search posts" />
          <button aria-label="Search" type="submit">
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <circle cx="8" cy="8" r="6"/><path d="m13 13 6 6"/>
            </svg>
          </button>
        </form>
      </header>
      <nav v-if="tags.length || query" aria-label="Filter by tag">
        <button :aria-pressed="!query" @click="find('')">All posts</button>
        <button v-for="tag in tags" :key="tag" :aria-pressed="query==='#'+tag" @click="find('#'+tag)">#{{tag}}</button>
      </nav>
      <p v-if="query" class="results">Results for “{{query}}” · {{posts.length}} <button @click="find('')">Clear ×</button></p>
      <p v-if="!posts.length" class="empty">{{query?'No matching articles.':'No published posts yet.'}}</p>
      <div v-else class="library" :class="{single:posts.length===1}">
        <div @mouseleave="hover=undefined" class="shelves">
          <template v-for="(p,i) in posts" :key="p.slug">
            <h3 v-if="shelf(p)!==shelf(posts[i-1])" :class="{featured:p.pinned}">{{p.pinned?'★ ':''}}{{shelf(p)}}</h3>
            <button class="book" :aria-label="p.title" :class="{selected:i===selectedIndex,featured:p.pinned}"
              :style="{'--hue':p.pinned?'#ffcd89':tones[i%tones.length]}"
              @click="emit('open',p.slug)" @mouseenter="hover=i" @focus="hover=i" @blur="hover=undefined">
              <svg viewBox="0 0 25 29" shape-rendering="crispEdges" aria-hidden="true">
                <path fill="#0d0c20" d="M1 2h2V0h21v28H3v-1H1z"/>
                <path fill="var(--hue)" d="M2 2h2V1h19v21H5v1H2zM3 26h20v2H3z"/>
                <path fill="#21133855" d="M5 1h2v21H5zM2 3h1v19H2zM3 21h20v1H3z"/>
                <path fill="#fdf1d6" d="M4 23h18v3H4zM9 6h11v2H9zm0 4h7v1H9z"/>
                <path fill="#cf546c" d="M15 23h4v6h-1v-1h-2v1h-1z"/>
              </svg>
              <span class="copy">
                <small><b>{{String(i+1).padStart(2,'0')}}</b> &nbsp;{{p.date}} <em v-if="read.includes(p.slug)">✓ Read</em></small>
                <strong>{{p.title}}</strong>
                <span v-if="p.tags?.length" class="labels">{{p.tags.map(t=>'#'+t).join('  ')}}</span>
                <span v-if="posts.length===1 && (p.summary||p.subtitle)" class="excerpt">{{p.summary||p.subtitle}}</span>
                <span v-if="posts.length===1" class="read">Read article →</span>
              </span>
              <span class="arrow">›</span>
            </button>
          </template>
        </div>
        <aside v-if="current">
          <button @click="emit('open',current.slug)" :key="current.slug">
            <div class="cover">
              <img v-if="current.cover && !broken.has(current.cover)" :src="current.cover" alt="" @error="broken.add(current.cover)"/>
              <svg class="art" aria-hidden="true" viewBox="0 0 180 88" shape-rendering="crispEdges">
                <defs>
                  <linearGradient id="shelf-sky" x2="0" y2="1">
                    <stop stop-color="#161744"/><stop offset="1" stop-color="#985083"/>
                  </linearGradient>
                  <radialGradient id="shelf-glow">
                    <stop stop-color="#ffaf73" stop-opacity=".8"/><stop offset="1" stop-color="#ffc077" stop-opacity="0"/>
                  </radialGradient>
                </defs>
                <path fill="url(#shelf-sky)" d="M0 0h180v88H0z"/>
                <circle cx="90" cy="49" r="48" fill="url(#shelf-glow)" />
                <path fill="#3b285b" d="m0 36 22 16 10-5 22 18 48-5 34-9 10 5 24-18 10 8v42H0z"/>
                <path fill="#211a42" d="m0 46 12 10 6-5 20 19 25 7h60l21-9 5 3 22-17 9 6v28H0z"/>
                <rect v-for="i in 60" :key="i" :x="i*73%180" :y="i*43%70" fill="#ffe7aa" width="1" height="1"/>
                <g class="floating">
                  <path fill="#372046" d="M51 46h78v24H98v4H82v-4H51z"/>
                  <path fill="#f07068" d="M52 48h76v20H95v3H85v-3H52z"/>
                  <path fill="#ffb778" d="M55 44h24v3h22v-3h24v21h-24v2H79v-2H55z"/>
                  <path fill="#ffedb5" d="M57 39h17v2h9v2h4v2h6v-2h4v-2h9v-2h17v22h-19v1h-7v2H83v-2h-7v-1H57z"/>
                  <path fill="#db885b" d="M89 46h2v19h-2zM63 46h16v1H63zm0 5h18v1H63zm0 5h12v1H63zm38-10h16v1h-16zm-2 5h18v1H99zm3 5h12v1h-12z"/>
                  <path fill="#f0646e" d="M106 55h4v19h-1v-2h-2v2h-1z"/>
                  <path fill="#ffe18a" d="M89 12h2v6h2v3h5v2h-5v3h-2v6h-2v-6h-2v-3h-5v-2h5v-3h2zM66 22h2v4h3v2h-3v3h-2v-3h-3v-2h3zm45-4h2v4h3v2h-3v4h-2v-4h-4v-2h4z"/>
                </g>
              </svg>
            </div>
            <div v-if="posts.length>1" class="preview">
              <small>{{current.pinned?'★ PINNED':'PREVIEW'}}</small>
              <strong>{{current.title}}</strong>
              <p v-if="current.summary || current.subtitle" class="excerpt">{{current.summary||current.subtitle}}</p>
              <span class="read">Read article →</span>
            </div>
          </button>
        </aside>
      </div>
      <div class="hints" v-if="posts.length"><span>↑ ↓ Select</span><span>↵ Read</span><span>Ctrl K Search</span></div>
    </div>
  </section>
</template>

<style scoped>
.posts-list { cursor:default; background:radial-gradient(ellipse at 16% 49%,#62324830,transparent 60%),#100f20; color:var(--fg) }
button,a,input { font:inherit; color:inherit; border:none; background:none; text-decoration:none }
button,a { cursor:pointer }
button { text-align:left; overflow-wrap:anywhere }
button svg { width:17px; height:17px; flex:none }
.catalog { width:min(1060px,87%); margin:auto; padding:26px 0 44px }
.catalog header,h2,nav,form,.book,.hints,h3 { display:flex; align-items:center; gap:12px }
.catalog header { justify-content:space-between }
h2 { font-size:clamp(19px,2vw,24px) }
h2 svg { width:32px }
h2 small { font-size:13px; color:#ffd291; background:#3b2934; border-radius:4px; padding:2px 8px }
form { background:#171629; border:1px solid #44405c; border-radius:6px; gap:0; max-width:44% }
form:focus-within { border-color:var(--yellow) }
form input { min-width:0; padding:0 0 0 14px; font-size:14px; outline:none; width:100% }
form input::placeholder { color:#acaac5 }
form button { height:38px; width:42px; display:grid; place-items:center; color:var(--yellow); flex:none }
nav { gap:9px; flex-wrap:wrap; margin-top:20px }
nav button { border:1px solid #39354f; border-radius:4px; padding:5px 12px; font-size:13px; color:#c9c6e2 }
nav button:is(:hover,[aria-pressed=true]) { background:#402c32; border-color:#a87054; color:#ffcf8f }
.results,.empty { color:var(--gray); margin:18px 0 0; font-size:14px }
.results button { color:var(--green); padding:0 8px }
.library { display:grid; grid-template-columns:minmax(0,1.42fr) minmax(0,1fr); gap:4%; align-items:start; margin-top:24px }
h3 { margin:22px 0 12px; color:#aaa5cb; font-size:14px; letter-spacing:.08em; text-transform:uppercase }
h3:first-child { margin-top:0 }
h3::after { content:''; height:1px; flex:1; background:linear-gradient(90deg,currentColor,transparent); opacity:.36 }
.featured,.read,aside small { color:#ffcf8f }
.book { width:100%; padding:16px 18px; gap:16px; background:#1a192e; margin-bottom:10px; border:1px solid #35354e; border-radius:6px; transition:background .2s,border-color .2s }
.book.selected,.book:hover,.book:focus-visible { border-color:var(--hue); background:linear-gradient(110deg,color-mix(in srgb,var(--hue) 13%,#17182d),#19192f) }
.book svg { width:35px; height:44px; transition:transform .22s }
.book:hover svg { transform:rotate(-9deg) translateY(-3px) }
.copy { min-width:0; flex:1 }
.copy b,.labels,.arrow { color:var(--hue) }
small,.labels,.hints { font-size:13px; color:var(--gray) }
.labels { display:block; color:#b7afd3 }
em { margin-left:10px; color:var(--green); font-style:normal }
strong { display:block; color:var(--fg); margin:4px 0; font-size:clamp(17px,1.42vw,21px); line-height:1.5 }
.arrow { font-size:28px }
aside { position:sticky; top:24px; background:#1e1b33; border:1px solid #484061; border-radius:7px; overflow:hidden; box-shadow:0 5px #0b0a19 }
aside button { display:block; width:100% }
.cover { width:100%; aspect-ratio:180/88; background:#191934; position:relative }
.cover img { position:absolute; inset:0; z-index:1 }
.cover > * { width:100%; height:100%; display:block; object-fit:cover }
.preview { padding:18px 22px }
.excerpt { color:#c0bad7; display:-webkit-box; -webkit-line-clamp:3; -webkit-box-orient:vertical; overflow:hidden; font-size:14px; margin:12px 0 }
.read { display:inline-block; margin-top:14px; font-size:14px }
.hints { margin-top:20px; gap:1.4rem }
.single { align-items:center }
.single .arrow { display:none }
.single .book { padding:24px 20px }
.single .book svg { align-self:start }
.floating { animation:float 4s steps(10) infinite }
@keyframes float { 50% { transform:translateY(-3px) } }
@media(max-width:1000px){.catalog { width:91% }}
@media(max-width:760px){
  .catalog { padding:20px 0 30px }
  form { max-width:45%; flex:1 }
  form input { padding-left:8px; font-size:16px }
  form button { width:32px }
  h2 { gap:6px; font-size:16px }
  h2 svg { width:23px }
  h2 small { padding:1px 4px; font-size:11px }
  nav { gap:7px; margin-top:14px }
  nav button { padding:5px 9px; font-size:12px }
  .library { display:flex; flex-direction:column; gap:14px; margin-top:18px }
  .shelves,aside { width:100% }
  aside { position:static }
  .library:not(.single) aside { display:none }
  .book,.single .book { gap:10px; padding:12px }
  .book svg { width:27px }
  .hints { display:none }
  strong { font-size:16px }
}
</style>
