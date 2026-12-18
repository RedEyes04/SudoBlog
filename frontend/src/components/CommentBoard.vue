<script setup lang="ts">
import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue'
import { inboxHeaders, replyTarget } from '../composables/notifications'
import type { CommentEntry, CommentMode } from '../types/comment'
import { award } from '../composables/world'
import { siteConfig } from '../data/config'
import CommentAvatar from './CommentAvatar.vue'

const props = defineProps<{ page:string }>()
const emit = defineEmits<{ count:[value:number], jump:[] }>()
const highlight = ref('')
const board = ref<HTMLElement>()
const items = ref<CommentEntry[]>([])
const mode = ref<CommentMode>()
const form = reactive({ name:'', email:'', website:'', text:'' })
const reply = ref<CommentEntry>()
const editor = ref<HTMLTextAreaElement>()
const sending = ref(false)
const loading = ref(false)
const error = ref('')
const notice = ref('')
const limit = ref(10)
const names = computed(() => new Map(items.value.map(i => [i.id,i.name])))
const threads = computed(() => {
  const roots: CommentEntry[][] = []
  const byId = new Map<string,CommentEntry[]>()
  for (const entry of items.value) {
    const thread = byId.get(entry.parent) || []
    if (!thread.length) roots.push(thread)
    thread.push(entry)
    byId.set(entry.id,thread)
  }
  return roots.reverse()
})

async function load() {
  loading.value = true
  error.value = ''
  try {
    const res = await fetch('/api/comments?page=' + encodeURIComponent(props.page), {cache:'no-store'})
    if (!res.ok) throw Error()
    const data = await res.json()
    items.value = data.items
    emit('count', data.items.length)
    mode.value = data.mode
    const target = replyTarget.value
    if (target?.page === props.page) {
      replyTarget.value = undefined
      const index = threads.value.findIndex(thread => thread.some(i => i.id === target.id))
      if (index < 0) {
        error.value = 'This reply is no longer available.'
        board.value?.scrollIntoView({block:'center'})
        return
      }
      limit.value = Math.max(limit.value,index+1)
      highlight.value = target.id
      emit('jump')
      await nextTick()
      const el = board.value?.querySelector<HTMLElement>('.highlight')
      el?.focus({preventScroll:true})
      el?.scrollIntoView({block:'center'})
    }
  } catch { error.value = 'Could not load comments. Try refreshing.' }
  finally { loading.value = false }
}
onMounted(load)
watch(replyTarget, target => { if (target?.page === props.page && !loading.value) void load() })

function respond(item: CommentEntry) {
  reply.value = item
  notice.value = ''
  editor.value?.focus()
  editor.value?.scrollIntoView({ block:'center' })
}
async function submit() {
  if (sending.value || !form.text.trim() || !form.name.trim()) return
  sending.value = true
  error.value = notice.value = ''
  try {
    const res = await fetch('/api/comments', {
      method:'POST', headers:{'Content-Type':'application/json', ...inboxHeaders(true)},
      body:JSON.stringify({ ...form, page:props.page, parent:reply.value?.id }),
    })
    const data = await res.json()
    if (!res.ok) {
      error.value = data.error || 'Unable to send your comment.'
      return
    }
    form.text = ''
    reply.value = undefined
    award('voice')
    notice.value = data.status === 'pending' ? 'Thanks! Your message is awaiting approval.' : 'Message sent.'
    await load()
  } catch { error.value = 'Unable to send. Check your connection.' }
  finally { sending.value = false }
}
</script>

<template>
  <div ref="board" class="board" @keydown.stop>
    <div class="bar">
      <strong><b>&gt;_</b> Comments <small>{{ items.length }}</small></strong>
      <button type="button" :disabled="loading || sending" @click="load">{{ loading ? 'Loading…' : '↻ Refresh' }}</button>
    </div>
    <form v-if="mode && mode !== 'closed'" @submit.prevent="submit">
      <div class="identity">
        <CommentAvatar :name="form.name || 'visitor'" />
        <input v-model="form.name" aria-label="Nickname" placeholder="Nickname *" maxlength="32" required autocomplete="nickname">
        <input v-model="form.email" aria-label="Email" placeholder="Email · private *" type="email" required maxlength="254" autocomplete="email">
        <input v-model="form.website" aria-label="Website" placeholder="Website · example.com" inputmode="url" maxlength="500">
      </div>
      <div v-if="reply" class="replying">↳ @{{ reply.name }} <button type="button" @click="reply = undefined">× Cancel</button></div>
      <textarea ref="editor" v-model="form.text" rows="4" maxlength="2000" required placeholder="Leave a message…" aria-label="Message" :disabled="sending" @keydown.ctrl.enter.prevent="editor?.form?.requestSubmit()" />
      <div class="actions">
        <button v-for="icon in ['👋','✨','❤️','🚀','🐈']" :key="icon" type="button" :disabled="sending || form.text.length+icon.length>2000" @click="form.text += icon; editor?.focus()">{{ icon }}</button>
        <small>{{ form.text.length }}/2000</small>
        <button class="send" type="submit" :disabled="sending || !form.text.trim() || !form.name.trim()">{{ sending ? 'Sending…' : reply ? 'Reply ↵' : 'Send ↵' }}</button>
      </div>
      <small>Numeric QQ emails use your QQ avatar. {{ mode === 'review' ? 'Comments are reviewed before publishing.' : '' }}</small>
    </form>
    <p v-if="mode === 'closed'">Comments are closed.</p>
    <p v-if="notice" role="status">{{ notice }}</p>
    <p v-if="error" role="alert">{{ error }}</p>
    <p v-if="!items.length && mode && mode !== 'closed' && !error && !notice">No messages yet. Say hello!</p>
    <div v-for="thread in threads.slice(0,limit)" :key="thread[0].id" class="thread">
      <div v-for="item in thread" :key="item.id" class="entry" tabindex="-1" :class="{child:item.parent, highlight:item.id===highlight}">
        <CommentAvatar :name="item.name" :src="item.owner && siteConfig.avatar ? siteConfig.avatar : item.qqAvatar ? '/api/comments/avatar/'+item.id : ''"/>
        <div class="message">
          <div class="author">
            <a v-if="item.website" :href="item.website" target="_blank" rel="nofollow ugc noopener noreferrer">{{ item.name }} ↗</a>
            <strong v-else>{{ item.name }}</strong>
            <small v-if="item.owner" class="owner">站长</small>
            <small v-if="item.parent">↳ @{{ names.get(item.parent) }}</small>
            <time :datetime="item.created">{{ new Date(item.created).toLocaleString() }}</time>
          </div>
          <div class="copy">{{ item.text }}</div>
          <button v-if="mode !== 'closed'" :disabled="sending" @click="respond(item)">↳ Reply</button>
        </div>
      </div>
    </div>
    <button v-if="threads.length > limit" @click="limit += 10">Load more ↓</button>
  </div>
</template>

<style scoped>
.board { --edge: #acbcff30; width: 100%; margin: 1.5rem auto; color: #dae2fa; font: 15px/1.6 var(--font); text-align:left; overflow-wrap:anywhere; }
.board * { box-sizing: border-box; }
.bar,.actions,.entry,.author,.replying { display:flex; align-items:center; gap:.6rem; flex-wrap:wrap; }
.bar,.replying { justify-content:space-between; margin-bottom:.75rem; }
.bar strong { font-size:1.08rem; }
b,.board a,.replying,[role=status],.board button:hover {color:#6debd7}
.board small,.board time,.board p { font-size:.86em; color:#aebbd9; }
.board [role=alert] { color:#ffa3ba; }
.board button { font:inherit; font-size:.9em; background:none; border:0; color:#b3c2e5; padding:4px 0; cursor:pointer; }
.board button:disabled { opacity:.5; cursor:default; }
.board form { border:1px solid var(--edge); background:#0d1429dc; border-radius:14px; padding:1rem; }
.identity { display:grid; gap:.75rem; grid-template-columns:auto 1fr 1.3fr 1fr; margin-bottom:.85rem; }
.board input,.board textarea { font:inherit; min-width:0; width:100%; color:inherit; background:#070d1e99; border:1px solid var(--edge); border-radius:7px; padding:.55rem .7rem; }
.board textarea { display:block; resize:vertical; min-height:6rem; }
.board input::placeholder,.board textarea::placeholder { color:#929fbe; opacity:1 }
.board p { margin:1rem 0; }
.board :focus-visible { outline:1px solid #6debd7; }
.actions { margin:.65rem 0 .3rem; }
.actions small,time { margin-left:auto; }
.actions button:not(.send) { font-size:1.1em; padding:3px; }
.board .send { color:#091827; background:#6debd7; padding:.45rem 1rem; border-radius:6px; font-weight:700; }
.board .send:hover {color:#091827; background:#9df8eb}
.thread { margin-top:1rem; border-top:1px solid var(--edge); }
.entry { padding-top:1rem; align-items:flex-start; flex-wrap:nowrap; gap:.85rem; }
.entry.highlight { padding:1rem; background:#71f3d910; border-left:3px solid var(--green); box-shadow:0 0 22px #71f3d913 }
.child { margin:.45rem 0 0 1.2rem; padding:.7rem 0 0 1.2rem; border-left:1px solid var(--edge); }
.message {flex:1; min-width:0}
.copy {white-space:pre-wrap; margin:.35rem 0}
.author .owner { color:#ffca94; background:#ffca9414; border-radius:4px; padding:0 .4em }
@media(max-width:650px) {
  .identity { grid-template-columns:auto 1fr; }
  .identity input:not(:first-of-type) {grid-column:1/-1}
  .actions {gap:.3rem}
  .actions button:not(.send) {padding:0}
  .actions small {display:none}
  .board .send {margin-left:auto}
  .board input,.board textarea {font-size:16px}
  .child {padding-left:.65rem; margin-left:.5rem}
}
</style>
