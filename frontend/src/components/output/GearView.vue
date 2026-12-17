<script setup lang="ts">
import { computed, ref, watch, onMounted, onBeforeUnmount } from 'vue'
import { gear } from '../../data/config'
import { spriteFor } from '../../scene/gearSprites'
import GearRoom from '../GearRoom.vue'
import type { GearItem } from '../../types'

defineProps<{ paused: boolean }>()
const categories = { all:'All', electronics:'Electronics', sports:'Sports', dev:'Dev setup', other:'Other' }
type Filter = keyof typeof categories
const filters = computed(() => (Object.keys(categories) as Filter[]).map(key => ({
  key, label: categories[key], count: key === 'all' ? gear.value.length : gear.value.filter(item => item.category === key).length,
})).filter(option => option.count))
const active = ref<Filter>('all')
const items = computed(() => gear.value.filter(item => active.value === 'all' || item.category === active.value))
const selected = ref(0)
const current = computed(() => items.value[selected.value])
const broken = ref(new Set<string>())
const photo = ref<HTMLDialogElement>()
const showcase = ref<HTMLElement>()
const slots = ref<HTMLDivElement>()
const pad = (n: number) => String(n).padStart(2, '0')

function imageFor(item: GearItem, full = false) {
  const image = item.image && !broken.value.has(item.image) ? item.image : ''
  const sprite = spriteFor(item.name)
  return (full ? image || sprite : sprite || image) || ''
}

function chooseFilter(key: Filter) {
  if (active.value === key) return
  const previous = current.value
  active.value = key
  selected.value = Math.max(0, items.value.indexOf(previous))
}

function chooseItem(i: number) {
  selected.value = i
  // On short screens the shelf can sit below the stand.
  if ((showcase.value?.getBoundingClientRect().top ?? 0) < -24) {
    showcase.value?.scrollIntoView({ block: 'start' })
  }
}

function step(delta: number) {
  const count = items.value.length
  if (count < 2) return
  selected.value = (selected.value + count + delta) % count
  if (photo.value?.open) photo.value.scrollTop = 0
}

function shuffle() {
  step(1 + Math.floor(Math.random() * (items.value.length - 1)))
}

function keydown(e: KeyboardEvent) {
  if (e.defaultPrevented || e.isComposing || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return
  if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
  const target = e.target as HTMLElement
  if (!photo.value?.open && document.querySelector('dialog[open]')) return
  if (target.closest('textarea,select,[contenteditable],nav,.nav-area') ||
    (target instanceof HTMLInputElement && (target.value || !target.classList.contains('terminal-input')))) return
  e.preventDefault()
  step(e.key === 'ArrowRight' ? 1 : -1)
  if (slots.value?.contains(target)) slots.value.querySelectorAll('button')[selected.value]?.focus()
}

let swipeStart: { x: number, y: number } | undefined
function touchStart(e: TouchEvent) {
  swipeStart = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : undefined
}
function touchEnd(e: TouchEvent) {
  if (!swipeStart) return
  const dx = e.changedTouches[0].clientX - swipeStart.x
  const dy = e.changedTouches[0].clientY - swipeStart.y
  if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)*1.5) step(dx < 0 ? 1 : -1)
  swipeStart = undefined
}

// Preserve selection when the admin updates or reorders the collection in another tab.
watch(gear, (_next, previous) => {
  const before = previous.filter(item => active.value === 'all' || item.category === active.value)[selected.value]
  if (!items.value.length) active.value = 'all'
  const i = items.value.findIndex(item => item.name === before?.name && item.image === before?.image)
  selected.value = i >= 0 ? i : 0
  if (!current.value) photo.value?.close()
})
onMounted(() => window.addEventListener('keydown', keydown))
onBeforeUnmount(() => window.removeEventListener('keydown', keydown))
</script>

<template>
  <article class="gear">
    <header>
      <h1>Gear<span>_</span></h1>
      <button v-if="items.length > 1" class="random" @click="shuffle">
        <svg viewBox="0 0 18 18" aria-hidden="true">
          <path fill="#c5a4ff" d="M2 2h14v1h1v13h-1v1H2v-1H1V3h1z"/>
          <path fill="#7257b4" d="M2 14h13V3h2v13h-1v1H2z"/>
          <path fill="#ebdeff" d="M2 2h13v1H3v10H2z"/>
          <path fill="#211d43" d="M4 4h2v2H4zm7 0h2v2h-2zM4 11h2v2H4zm7 0h2v2h-2zM7 7h3v3H7z"/>
        </svg>
        Random item
      </button>
    </header>

    <template v-if="current">
      <section ref="showcase" class="showcase" @touchstart.passive="touchStart" @touchend.passive="touchEnd">
        <GearRoom :paused="paused" :name="current.name" :image="imageFor(current)" :pixel="!!spriteFor(current.name)"
          @photo="photo?.showModal()" @failed="broken.add(current.image)" />

        <div class="info">
          <div class="controls">
            <span class="type" :class="{ sports: current.category==='sports' }">
              <svg v-if="current.category==='sports'" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true">
                <path d="M10 1h4v4h-4zM6 6h5v2h2v1h4v2h-5v-1h-2v2h2v1h1v4h-2v-3H8v-2H7v2H5v2H1v-2h3v-2h1v-2h2V8H5v2H2V8h2V6z"/>
              </svg>
              <svg v-else viewBox="0 0 18 18" fill="currentColor" aria-hidden="true">
                <path fill-rule="evenodd" d="M1 2h16v11h-7v2h3v1H5v-1h3v-2H1zm2 2v7h12V4z"/>
                <path d="M5 5h1v1h1v1h1v1H7v1H6v1H5V8h1V7H5zm4 4h4v1H9z"/>
              </svg>
              {{ categories[current.category] }}
            </span>
            <div v-if="items.length>1" class="stepper">
              <button aria-label="Previous item" @click="step(-1)"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M7 1h2v2H7v2H5v2h2v2h2v2H7V9H5V7H3V5h2V3h2z"/></svg></button>
              <span><b>{{ pad(selected+1) }}</b> / {{ pad(items.length) }}</span>
              <button aria-label="Next item" @click="step(1)"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M5 1H3v2h2v2h2v2H5v2H3v2h2V9h2V7h2V5H7V3H5z"/></svg></button>
            </div>
          </div>
          <div aria-live="polite" aria-atomic="true">
            <div :key="current.name + selected" class="description">
              <h2>{{current.name}}</h2>
              <p v-if="current.specs" class="specs">{{current.specs}}</p>
              <p v-if="current.notes" class="notes">{{current.notes}}</p>
            </div>
          </div>
          <div class="actions">
            <button @click="photo?.showModal()">
              <svg viewBox="0 0 18 16" fill="currentColor" aria-hidden="true">
                <path fill-rule="evenodd" d="M1 4h4V2h1V1h6v1h1v2h4v1h1v9h-1v1H1v-1H0V5h1zm6 2v1H6v4h1v1h4v-1h1V7h-1V6zm1 2h2v2H8zM2 6h2v1H2z"/>
              </svg>
              {{ current.image && !broken.has(current.image) ? 'View photo' : 'Inspect' }}
            </button>
            <a v-if="current.link" :href="current.link" target="_blank" rel="noopener noreferrer">View product ↗</a>
          </div>
        </div>
      </section>

      <section class="inventory" aria-label="Inventory">
        <div class="bar">
          <h3>
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path fill="#aa575c" d="M7 0h6v4h3v2h2v4h2v7h-2v2H2v-2H0v-7h2V6h2V4h3zm2 2v2h2V2z"/>
              <path fill="#ffbf87" d="M5 4h10v1h1v2h1v10H3V7h1V5h1zM0 11h2v5H0zm18 0h2v5h-2z"/>
              <path fill="#e87d61" d="M4 8h12v2H4zm1 3h10v6H5z"/>
              <path fill="#633d50" d="M8 6h4v3H8zm-2 6h8v1H6z"/>
              <path fill="#fff5b2" d="M9 6h2v2H9zm3 6h1v3h-1z"/>
            </svg>
            Inventory
          </h3>
          <nav aria-label="Equipment categories">
            <button v-for="f in filters" :key="f.key" :aria-pressed="active===f.key" @click="chooseFilter(f.key)">
              {{ f.label }} <small>{{ f.count }}</small>
            </button>
          </nav>
        </div>
        <div ref="slots" class="slots" :style="{ '--count': gear.length }">
          <button v-for="(g,i) in items" :key="g.name+i" :aria-label="g.name" :aria-pressed="i===selected"
            :tabindex="i===selected?0:-1" @click="chooseItem(i)">
            <img v-if="imageFor(g)" :src="imageFor(g)" :class="{ pixel: !!spriteFor(g.name) }" alt="" @error="broken.add(g.image)" />
            <b v-else>{{g.name[0]}}</b>
            <span class="tooltip" aria-hidden="true">{{g.name}}</span>
          </button>
        </div>
      </section>
    </template>
    <p v-else class="empty">The equipment shelf is empty.</p>

    <dialog ref="photo" aria-label="Gear photo" @click.self="photo?.close()" @touchstart.passive="touchStart" @touchend.passive="touchEnd">
      <div v-if="current" class="lightbox">
        <button class="close" aria-label="Close" @click="photo?.close()">×</button>
        <div class="photo" :class="{ sunset: current.category === 'sports' }">
          <span class="serial" aria-hidden="true">{{ categories[current.category] }} / {{ pad(selected + 1) }}</span>
          <div class="orbit" aria-hidden="true"></div>
          <img v-if="imageFor(current,true)" :key="current.name" loading="lazy" :src="imageFor(current,true)" :alt="current.name"
            :class="{ pixel: !current.image || broken.has(current.image) }" @error="broken.add(current.image)" />
          <span v-else>Photo unavailable</span>
        </div>
        <div class="caption">
          <button v-if="items.length>1" aria-label="Previous photo" @click="step(-1)">←</button>
          <div><b>{{ current.name }}</b><p>{{ current.specs }}</p></div>
          <button v-if="items.length>1" aria-label="Next photo" @click="step(1)">→</button>
        </div>
      </div>
    </dialog>
  </article>
</template>

<style scoped>
.gear {
  width:min(89%, clamp(66rem, 78vw, 76rem));
  margin:0 auto;
  padding:clamp(1rem, 15vh - 82px, 6rem) 0 2rem;
  --rule:#8697cc3b;
  --muted:#adb9da;
}
button,a {
  font:inherit;
  color:inherit;
  background:none;
  border:0;
  text-decoration:none;
  cursor:pointer;
  display:inline-flex;
  align-items:center;
  justify-content:center;
  gap:.6em;
  min-height:40px;
  transition:color .18s, background .18s;
}
svg { width:1.35em; height:1.35em; shape-rendering:crispEdges; flex:none; }
header, .controls, .bar, .stepper, .type, .actions, h3, nav, .caption {
  display:flex;
  align-items:center;
}
header, .controls, .bar, .caption { justify-content:space-between; }
header { margin-bottom:clamp(1rem, 3vh, 2rem); }
h1 { font-size:clamp(30px,4vw,44px); letter-spacing:-.045em; line-height:1.25; }
h1 span, button:hover, a:hover { color:var(--green); }
.random { color:#cdb3fa; font-size:max(.9em,14px); }
.random:hover svg { animation:roll .38s steps(7); }
@keyframes roll { to { transform:rotate(180deg); } }
.showcase {
  display:grid;
  grid-template-columns:1.18fr 1fr;
  align-items:start;
  gap:clamp(1.6rem,4vw,3.5rem);
  scroll-margin-top:3.25rem;
  touch-action:pan-y pinch-zoom;
}
.room { box-shadow:0 9px 35px #02051d30; }
.info { overflow-wrap:anywhere; min-width:0; padding-top:clamp(0px, 7vw - 68px, 2rem); }
.controls { margin-bottom:1em; }
.type { gap:.65em; color:var(--green); font-size:.89em; }
.type.sports { color:var(--yellow); }
.stepper { gap:.6rem; color:var(--muted); font-size:max(13px,.82em); }
.stepper b { color:var(--fg); }
.stepper button { width:32px; min-height:34px; }
.stepper svg { width:14px; height:14px; fill:currentColor; }
.stepper button:hover { background:#88ffe018; }
.stepper button:last-child { margin-right:-.55em; }
.description { animation:switch .23s ease-out; }
@keyframes switch { from { transform:translateY(4px); opacity:.25; } }
h2 { font-size:clamp(26px,2.85vw,38px); line-height:1.25; letter-spacing:-.04em; }
.specs { margin-top:.45em; color:#b3bddc; font-size:.93em; }
.notes { min-height:2lh; color:#d7def2; line-height:1.85; margin:1.3em 0; white-space:pre-line; }
.actions { margin-top:1.7em; gap:1.7em; flex-wrap:wrap; font-size:max(14px,.89em); }
.actions button { background:var(--green); color:#0b1830; padding:.65em 1.2em; border-radius:5px; font-weight:bold; }
.actions button:hover { background:#a6ffea; }
.actions a { color:#b3d7f5; }
.actions a:hover { color:var(--green); }
.inventory { margin-top:clamp(1.45rem, 5vh, 3.6rem); }
.bar { gap:1rem; margin-bottom:.95rem; }
.bar::after { content:''; height:1px; background:var(--rule); flex:1; }
h3 { gap:.65em; font-size:1.1em; }
nav { order:1; gap:clamp(.8rem,2vw,1.85rem); font-size:max(13px,.88em); color:var(--muted); flex-wrap:wrap; }
nav button { position:relative; gap:.45em; }
nav button[aria-pressed=true] { color:var(--green); }
nav button[aria-pressed=true]::after { content:''; position:absolute; bottom:1px; inset-inline:0; height:2px; background:var(--green); }
nav small { font-size:.85em; opacity:.8; }
.slots {
  --columns:min(17, var(--count));
  display:grid;
  grid-template-columns:repeat(var(--columns),minmax(0,1fr));
  gap:clamp(6px,.6vw,10px);
  max-width:calc(var(--count) * 72px);
}
.slots button {
  position:relative;
  aspect-ratio:1;
  width:100%;
  min-height:0;
  background:#10162b;
  border:1px solid #394368;
  border-radius:5px;
  box-shadow:inset 0 3px #070b1a8f, 0 2px 0 #0508166e;
}
.slots button:hover { background:#242951; border-color:#968adc; }
.slots button[aria-pressed=true] {
  background:#183346;
  border-color:var(--green);
  box-shadow:inset 0 0 16px #4bdfc628,0 0 15px #5cfbde25;
}
.slots button[aria-pressed=true]::before {
  content:'';
  position:absolute;
  inset:-3px;
  --corner:linear-gradient(var(--green),var(--green));
  background:var(--corner) left top,var(--corner) right top,var(--corner) left bottom,var(--corner) right bottom,
    var(--corner) left top,var(--corner) right top,var(--corner) left bottom,var(--corner) right bottom;
  background-size:10px 3px,10px 3px,10px 3px,10px 3px,3px 10px,3px 10px,3px 10px,3px 10px;
  background-repeat:no-repeat;
}
.slots img { width:84%; height:84%; object-fit:contain; transition:transform .16s; }
.pixel { image-rendering:pixelated; }
.tooltip {
  display:none;
  position:absolute;
  bottom:calc(100% + 10px);
  background:#070a19;
  border:1px solid #4d557b;
  padding:5px 9px;
  color:var(--fg);
  border-radius:4px;
  white-space:nowrap;
  max-width:min(11rem,30vw);
  overflow:hidden;
  text-overflow:ellipsis;
  font-size:13px;
  z-index:1;
  pointer-events:none;
}
.slots button:first-child .tooltip { left:0; }
.slots button:last-child .tooltip { right:0; }
@media(hover:hover) {
  .slots button:focus-visible .tooltip,
  .slots:not(:has(:focus-visible)) button:hover .tooltip { display:block; }
  .slots button:hover img { transform:translateY(-4px) scale(1.12); }
}
.empty { color:var(--muted); }
dialog {
  width:min(90vw,620px);
  max-height:86dvh;
  margin:auto;
  background:#10152c;
  border:1px solid #494773;
  border-radius:8px;
  color:var(--fg);
  overflow:auto;
  padding:0;
}
dialog::backdrop { background:#050719d9; }
.lightbox { position:relative; touch-action:pan-y pinch-zoom; }
.photo {
  display:grid;
  place-items:center;
  height:min(55dvh,440px);
  position:relative; isolation:isolate; overflow:hidden;
  --light:#70f7e4; --bloom:#3268a1; --horizon:#7a64c2;
  background:radial-gradient(ellipse at 50% 43%,var(--bloom),transparent 67%),linear-gradient(#090f29,#222353 60%,var(--horizon) 78%,#171639 79%,#080d23);
}
.photo.sunset { --light:#ffcf84; --bloom:#784681; --horizon:#d86984; }
.serial { position:absolute; top:20px; left:20px; color:var(--light); font-size:12px; letter-spacing:.1em; text-transform:uppercase; }
.photo::before, .photo::after { content:""; position:absolute; z-index:-1; }
.photo::before {
  inset:0;
  background:radial-gradient(#dbeaff 1px, transparent 1.4px) 0 0/93px 103px, radial-gradient(#b9d8ff 1px,transparent 1.4px) 25px 8px/71px 57px;
  mask-image:linear-gradient(transparent 8%,#0009 25%,#0004 66%,transparent 78%);
}
.photo::after {
  inset:78% -55% -40%; transform-origin:top; transform:perspective(165px) rotateX(62deg);
  background:linear-gradient(#b7a0ff66 1px,transparent 1px) 0 0/100% 22px,linear-gradient(90deg,#b7a0ff55 1px,transparent 1px) center/42px 100%;
}
.orbit {
  position:absolute; bottom:7%; width:63%; height:12%; border-radius:50%; z-index:-1;
  border:2px solid var(--light); background:#0c102b99; box-shadow:0 0 16px var(--light), inset 0 0 18px var(--light);
  animation:glimmer 4s ease-in-out infinite alternate;
}
@keyframes glimmer { to { opacity:.65; scale:.95; } }
.photo img { position:absolute; top:11%; z-index:0; width:82%; height:73%; min-height:0; object-fit:contain; filter:drop-shadow(0 12px 20px #04051ba8); animation:switch .25s; }
.close,.caption button { min-width:42px; font-size:22px; }
.close { position:absolute; top:12px; right:12px; background:#0b1025; z-index:1; border-radius:4px; }
.caption { padding:18px; gap:.8em; text-align:center; }
.caption div { flex:1; min-width:0; overflow-wrap:anywhere; }
.caption p { color:var(--gray); font-size:.88em; }
@media(max-width:1040px) {
  .slots { --columns:min(10,var(--count)); gap:10px; max-width:min(100%,calc(var(--columns)*74px)); }
  .showcase { grid-template-columns:1.1fr 1fr; }
  .controls { margin-bottom:.6em; }
  .notes { margin:.8em 0; }
  .actions { margin-top:1em; gap:1.25em; }
}
@media(max-height:760px) and (min-width:761px) {
  .gear { padding-top:1.1rem; padding-bottom:1.1rem; }
  .inventory { margin-top:1.25rem; }
  .bar { margin-bottom:.65rem; }
  header { margin-bottom:.9rem; }
}
@media(max-width:760px) {
  .gear { width:min(90%,540px); padding:1.1rem 0 2rem; }
  .showcase { display:block; }
  .info { margin-top:1rem; }
  .controls { margin-bottom:.45rem; }
  .type { font-size:14px; }
  .stepper button { width:36px; }
  .actions { gap:1.5em; }
  .actions button { padding:.45em 1em; }
  .notes { line-height:1.65; }
  .slots { --columns:min(7,var(--count)); gap:8px; }
  .inventory { margin-top:1.25rem; }
  .bar { flex-wrap:wrap; gap:0; margin-bottom:.75rem; }
  .bar::after { display:none; }
  nav { gap:1em; }
  h3 { font-size:14px; }
}
@media(max-width:480px) {
  .gear { width:91%; padding:.9rem 0 .5rem; }
  header { margin-bottom:.75rem; }
  .slots { --columns:min(6,var(--count)); }
  .info { margin-top:.6rem; }
  .controls { margin-bottom:.2rem; }
  .bar h3 { font-size:0; }
  .bar h3 svg { width:21px; height:21px; }
  .bar::after { display:block; margin:0 .8rem; }
  nav { gap:.84em; }
  .random { font-size:13px; }
}
@media(max-width:360px) {
  .actions { gap:.7rem; font-size:13px; }
  nav { font-size:12px; }
  .slots { --columns:min(5,var(--count)); }
}
</style>
