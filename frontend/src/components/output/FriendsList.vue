<script setup lang="ts">
import CommentBoard from '../CommentBoard.vue'
import { panel, stamps, collected, visit } from '../../composables/world'
import FriendRail from '../FriendRail.vue'
import { computed, ref, reactive } from 'vue'
import { siteConfig } from '../../data/config'
import type { Friend } from '../../types'

const props = defineProps<{
  friends: Friend[]
  guestbook?:boolean
}>()

// ── Application form ──
const broken = ref(new Set<string>())
const siteUrl = window.location.origin
const siteThumbnail = computed(() => {
  const fallback = siteUrl + '/site-thumbnail.jpg'
  const value = siteConfig.value.thumbnail?.trim()
  if (!value) return fallback
  try {
    const url = new URL(value, siteUrl)
    return ['https:', 'http:'].includes(url.protocol) ? url.href : fallback
  } catch {
    return fallback
  }
})
const stop = ref(0)
const station = ref<HTMLElement>()
function selectStop(index: number) {
  stop.value = index
  const el = station.value
  if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: 'start' })
}
const current = computed(() => props.friends[stop.value] || props.friends[0])
function hostname(url: string) {
  try {
    const parsed = new URL(url)
    return ['http:', 'https:'].includes(parsed.protocol) ? parsed.hostname : ''
  } catch { return '' }
}
function shuffle() {
  const count = props.friends.length
  selectStop((stop.value + 1 + Math.floor(Math.random() * (count - 1))) % count)
}
const showForm = ref(false)
const applying = ref(false)
const submitted = ref(false)
const submitError = ref('')

const applyForm = reactive({
  name: '',
  url: '',
  avatar: '',
  description: '',
  thumbnail: '',
})

async function handleApply() {
  if (applying.value || submitted.value) return
  if (!applyForm.name.trim() || !hostname(applyForm.url)) {
    submitError.value = 'Enter the site name and URL.'
    return
  }
  applying.value = true
  submitError.value = ''
  try {
    const resp = await fetch('/api/friends/apply', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: applyForm.name.trim(),
        url: applyForm.url.trim(),
        avatar: applyForm.avatar.trim(),
        description: applyForm.description.trim(),
        thumbnail: applyForm.thumbnail.trim(),
      }),
    })
    if (resp.ok) {
      submitted.value = true
    } else {
      const err = await resp.json()
      submitError.value = err.error || 'Unable to submit. Please try again.'
    }
  } catch {
    submitError.value = 'Connection failed. Please try again.'
  } finally {
    applying.value = false
  }
}


</script>

<template>
  <article class="friends">
    <header v-if="guestbook">
      <h1>Guestbook<span>_</span></h1>
      <a href="#/friends">All stops ↗</a>
    </header>
    <template v-else>
    <header>
      <h1>Friends<span>_</span></h1>
      <button class="apply-btn" :aria-expanded="showForm" @click="showForm = !showForm">
        {{ showForm ? '× Close' : '+ Request a link' }}
      </button>
    </header>

    <div v-if="showForm" class="exchange">
      <section>
        <h2>Link to this site</h2>
        <dl>
          <dt>Name</dt><dd>{{ siteConfig.title }}</dd>
          <dt>URL</dt><dd>{{ siteUrl }}</dd>
          <template v-if="siteConfig.avatar"><dt>Avatar</dt><dd>{{ siteConfig.avatar }}</dd></template>
          <template v-if="siteConfig.bio"><dt>Description</dt><dd>{{ siteConfig.bio.split('\n')[0] }}</dd></template>
          <dt>Thumbnail URL</dt>
          <dd><a :href="siteThumbnail" target="_blank" rel="noopener noreferrer">{{ siteThumbnail }}</a></dd>
        </dl>
      </section>
      <section>
        <h2>Request a link</h2>
        <p v-if="submitted" role="status">Thanks! Your site is waiting for review.</p>
        <form v-else class="apply-form" @submit.prevent="handleApply">
          <div class="form-row">
            <label for="friend-name">Site name <span class="required">*</span></label>
          <input id="friend-name" v-model="applyForm.name" type="text" class="form-input" placeholder="Your site name" required />
          </div>
          <div class="form-row">
            <label for="friend-url">Site URL <span class="required">*</span></label>
          <input id="friend-url" v-model="applyForm.url" type="url" class="form-input" placeholder="https://..." required />
          </div>
          <div class="form-row">
            <label for="friend-avatar">Avatar URL</label>
          <input id="friend-avatar" v-model="applyForm.avatar" type="url" class="form-input" placeholder="https://...avatar.png" />
          </div>
          <div class="form-row">
            <label for="friend-description">Description</label>
          <input id="friend-description" v-model="applyForm.description" type="text" class="form-input" placeholder="A short description of your site" />
          </div>
          <div class="form-row">
            <label for="friend-thumbnail">Thumbnail URL（缩略图）</label>
          <input id="friend-thumbnail" v-model="applyForm.thumbnail" type="url" class="form-input" placeholder="https://...thumbnail.png" />
          </div>
          <button type="submit" class="apply-btn" :disabled="applying || submitted">
            {{ applying ? 'Sending…' : submitted ? 'Sent ✓' : 'Submit request' }}
          </button>
          <p v-if="submitError" role="alert" class="apply-error">{{ submitError }}</p>
        </form>
      </section>
    </div>

    <section ref="station" class="station">
      <FriendRail :stop="stop" />
      <div v-if="current" class="ticket" aria-live="polite">
        <div class="number">STOP<strong>{{ String(stop + 1).padStart(2,'0') }}</strong></div>
        <img v-if="current.thumbnail && !broken.has(current.thumbnail)" :src="current.thumbnail" alt="" @error="broken.add(current.thumbnail)" />
        <div :key="current.id" class="details">
          <h2>{{ current.name }}</h2>
          <p>{{ current.description || hostname(current.url) }}</p>
        </div>
        <a v-if="hostname(current.url)" :href="current.url" @click="visit(current.id)" @auxclick.middle="visit(current.id)" target="_blank" rel="noopener noreferrer">Visit ↗</a>
      </div>
      <p v-else class="ticket">No stops yet. Request the first link!</p>
    </section>

    <section v-if="friends.length">
      <div class="heading">
        <h2>All stops <span>({{ friends.length }})</span></h2>
        <button @click="panel='passport'">Passport {{collected}}/{{friends.length}}</button>
        <button v-if="friends.length > 1" @click="shuffle">
          <svg width="17" height="17" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
            <path d="M1 4h3l3 3m4 4 3 3h3m-4-3 3 3-3 3M1 14h3L14 4h3m-4-3 3 3-3 3"/>
          </svg> Random stop
        </button>
      </div>
      <div class="grid">
        <button v-for="(friend,i) in friends" :key="friend.id" class="stop" :aria-pressed="i === stop" @click="selectStop(i)">
          <img v-if="friend.avatar && !broken.has(friend.avatar)" :src="friend.avatar" loading="lazy" alt="" @error="broken.add(friend.avatar)" />
          <span v-else class="initial">{{ friend.name.slice(0,1) }}</span>
          <span class="title">{{ friend.name }}<small>{{ hostname(friend.url) }}</small></span>
          <span v-if="stamps['/'+friend.id]" style="color:#ffadbf">✓</span><span class="dot" aria-hidden="true"></span>
        </button>
      </div>
    </section>
    </template>
    <section>
      <div v-if="!guestbook" class="heading"><h2><a href="#/guestbook">Guestbook ↗</a></h2></div>
      <p v-else>Leave a note for the next traveler.</p>
      <CommentBoard page="/guestbook" />
    </section>
  </article>
</template>

<style scoped>
.friends {
  width: min(90%, 960px);
  margin: 0 auto;
  padding: 2.2rem 0 5rem;
  overflow-wrap: anywhere;
}
header, .heading, .ticket, button { display:flex; align-items:center; gap: 1rem; }
header { justify-content:space-between; margin-bottom:1.25rem; }
h1 { font-size:clamp(28px,4vw,44px); letter-spacing:-.045em; }
h1 span, .heading button, .number, a { color:var(--green); }
h2 { font-size:1.06em; }
h2 span, p, small, label { color:var(--gray); }
button, a { font:inherit; font-size:max(.85em,13px); cursor:pointer; background:none; border:0; color:inherit; min-height:40px; }
.apply-btn, a {
  background:var(--green); color:#0b1930; padding:.65em 1.2em;
  border-radius:6px; font-weight:bold; text-decoration:none; white-space:nowrap;
}
.apply-btn:hover,a:hover { background:#acfbe9; }
.station, .exchange, .stop { border:1px solid var(--dark-gray); border-radius:10px; background:#10152c; }
.station { overflow:hidden; scroll-margin-top:48px; }
.ticket { padding:1.15rem 1.6rem; gap:1.5rem; }
.ticket img { width:90px; height:58px; object-fit:cover; border-radius:5px; }
.number { font-size:12px; letter-spacing:.17em; text-align:center; padding-right:1.6rem; border-right:1px dashed #62678c; }
strong { display:block; font-size:26px; line-height:1.2; letter-spacing:0; }
.details { flex:1; min-width:0; animation: enter .4s ease-out; }
p { font-size:max(.86em,13px); margin-top:.25rem; }
.heading { flex-wrap:wrap; margin:1.7rem 0 1rem; }
.heading::after { content:''; flex:1; height:1px; background:var(--dark-gray); }
.heading button { order:1; gap:.5em; }
.heading button:hover { color:white; }
.grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px; }
.stop { padding:1rem 1.2rem; color:var(--fg); text-align:left; transition:transform .2s, border-color .2s; }
.stop:hover { transform:translateY(-2px); border-color:var(--blue); }
.stop[aria-pressed=true] { background:#10212f; border-color:#58c7bd; }
.stop img,.initial { width:44px; height:44px; border-radius:7px; object-fit:cover; flex:none; }
.initial { display:grid; place-items:center; background:#3b3261; color:#ded2ff; font-size:1.4em; }
.title { font-weight:bold; font-size:1.15em; }
small { display:block; font-size:12px; font-weight:normal; margin-top:.18rem; }
.dot { width:10px; height:10px; border-radius:50%; border:2px solid #60688a; margin-left:auto; flex:none; }
[aria-pressed=true] .dot { background:var(--green); border-color:var(--green); box-shadow:0 0 10px #71f3d97a; }
.exchange { display:grid; grid-template-columns:2fr 3fr; gap:2rem; padding:1.4rem; margin-bottom:1.5rem; animation:enter .32s ease-out; }
@keyframes enter { from { opacity:0; transform:translateY(-5px); } }
.exchange > section { min-width: 0; overflow-wrap: anywhere; }
dl, label, input { font:inherit; font-size:14px; }
dd { margin: .25rem 0 0; overflow-wrap: anywhere; user-select: text; }
dd a { display: inline; white-space: normal; background: transparent; padding: 0; color: inherit; font: inherit; text-decoration: underline; }
dd a:hover { background: transparent; color: var(--green); }
dt { color:var(--green); margin-top:1rem; }
.form-row { margin:.7rem 0; }
input { display:block; margin-top:4px; width:100%; background:var(--bg); border:1px solid var(--dark-gray); border-radius:5px; color:inherit; padding:.6rem; }
.required, .apply-error { color:var(--red); }
@media(max-width:680px) {
  .grid,.exchange { grid-template-columns:1fr; }
  .ticket { padding:1rem; gap:1rem; flex-wrap:wrap; }
  .ticket img { display:none; }
  .number { padding-right:.75rem; }
  .ticket a,.apply-btn { padding:.7em; }
  .ticket .details { flex-basis:40%; }
  .stop { padding:.7rem 1rem; }
  .heading { margin:1rem 0 .6rem; gap:.65rem; }
  input { font-size:16px; }
}
</style>
