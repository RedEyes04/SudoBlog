<script setup lang="ts">
import MailSettings from '../components/MailSettings.vue'
import { inject, computed, onMounted, ref, watch } from 'vue'
import { useMessage } from 'naive-ui'
import api from '../api'
import { tr } from '../i18n'
import CommentAvatar from '../../components/CommentAvatar.vue'
import type { CommentEntry, CommentMode } from '../../types/comment'

type Row = CommentEntry & { email:string, unread?:boolean }
const pendingComments = inject('pendingComments', ref(0))
const rows = ref<Row[]>([])
const diaryTitles = ref<Record<string,string>>({})
function source(page:string) {
  return diaryTitles.value[page] ? tr('Diary') + ' · ' + diaryTitles.value[page] : page
}
type Identity = { id:string, email:string }
const identity = ref<Identity>()
const editing = ref(false)
const profile = ref<Identity>({ id:'', email:'' })
function editIdentity() {
  if (identity.value) profile.value = { ...identity.value }
  editing.value = true
}
function saveIdentity() {
  load(async () => {
    await api.put('/comments/admin/identity',profile.value)
    editing.value = false
  })
}
const mode = ref<CommentMode>()
const showMail = ref(false)
const commentMail = ref<{ time:string, status:string }>()
const busy = ref(false)
const loadError = ref(false)
const query = ref('')
const filter = ref('all')
const limit = ref(20)
const replying = ref('')
const draft = ref('')
const message = useMessage()
const statuses = { all:'All', pending:'Pending', published:'Published', hidden:'Hidden' }
const parents = computed(() => new Map(rows.value.map(i => [i.id,i])))
const blocked = computed(() => {
  const hidden = new Set<string>()
  for (const item of rows.value) {
    if (item.status !== 'published' || hidden.has(item.parent)) hidden.add(item.id)
  }
  return hidden
})
function statusOf(row:Row) {
  return blocked.value.has(row.parent) ? 'hidden' : row.status
}
const results = computed(() => rows.value.filter(i =>
  (filter.value === 'all' || filter.value === statusOf(i)) &&
  [i.name,i.email,i.page,source(i.page),i.text].some(value => value.toLowerCase().includes(query.value.trim().toLowerCase()))
).reverse())
watch([filter,query], () => limit.value = 20)

async function load(change?: () => Promise<unknown>) {
  if (busy.value) return
  busy.value = true
  try {
    if (change) {
      await change()
      message.success(tr('Saved'))
    }
    const { data } = await api.get('/comments/admin')
    commentMail.value = data.commentMail
    identity.value = data.identity
    if (!Array.isArray(data.items)) throw new Error('Invalid comments API response')
    loadError.value = false
    rows.value = data.items
    diaryTitles.value = data.diaryTitles || {}
    pendingComments.value = rows.value.filter(i => i.status === 'pending').length
    mode.value = data.mode
    const ids = rows.value.filter(item=>item.unread).map(item=>item.id)
    if (identity.value && ids.length) await api.put('/comments/admin/seen',{ids})
    if (change) {
      try { localStorage.setItem('sudo-feed-changed',String(Date.now())) } catch { /* refreshed on focus */ }
    }
  } catch { loadError.value = true }
  finally { busy.value = false }
}
const path = (id:string) => '/comments/admin/' + id
function changeMode(value:CommentMode) { load(() => api.put('/comments/admin',{mode:value})) }
function moderate(id:string,status:string) { load(() => api.put(path(id),{status})) }
function remove(id:string) { load(() => api.delete(path(id))) }
function reply(id:string) {
  if (!draft.value.trim()) return
  load(async () => {
    await api.post(path(id),{text:draft.value})
    replying.value = draft.value = ''
  })
}
onMounted(() => load())
</script>

<template>
  <div>
    <n-alert v-if="loadError" type="error" style="margin-bottom:12px">{{ tr('Could not load comments. Check the comments API and reverse proxy.') }}</n-alert>
    <n-button v-if="!mode" :loading="busy" @click="load()">{{ tr('Reload') }}</n-button>
    <n-card v-else-if="!identity || editing" class="setup">
      <div class="info">
        <CommentAvatar :name="profile.id || 'Owner'" />
        <h2>{{ identity ? tr('Owner identity') : tr('Set up your owner identity') }}</h2>
      </div>
      <p>{{ tr('Anyone entering both your ID and email can post with the owner badge. Your email stays private.') }}</p>
      <form @submit.prevent="saveIdentity">
        <n-form-item :label="tr('Owner ID')" label-placement="top">
          <n-input v-model:value="profile.id" :maxlength="32" placeholder="REDEYES" show-count />
        </n-form-item>
        <n-form-item :label="tr('Owner email')" label-placement="top">
          <n-input v-model:value="profile.email" :maxlength="254" placeholder="hello@example.com" :input-props="{ type:'email', required:true }" />
        </n-form-item>
        <n-space>
          <n-button attr-type="submit" type="primary" :loading="busy" :disabled="!profile.id.trim() || !profile.email.trim()">
            {{ identity ? tr('Save') : tr('Save and continue') }}
          </n-button>
          <n-button v-if="identity" :disabled="busy" @click="editing=false">{{ tr('Cancel') }}</n-button>
        </n-space>
      </form>
    </n-card>
    <template v-else>
    <div class="toolbar">
      <h2>{{ tr('Comments') }}</h2>
      <n-button :type="showMail ? 'primary' : 'default'" :aria-expanded="showMail" @click="showMail = !showMail">{{ tr('Email notifications') }}</n-button>
      <n-button :disabled="busy" @click="editIdentity">{{ tr('Owner identity') }} · {{ identity.id }}</n-button>
      <n-select :value="mode" :disabled="busy || !mode" style="width:165px" :options="[
        {label:tr('Open comments'),value:'open'},
        {label:tr('Review first'),value:'review'},
        {label:tr('Read only'),value:'closed'}
      ]" @update:value="changeMode" />
      <n-button :loading="busy" @click="load()">{{ tr('Reload') }}</n-button>
    </div>
    <p v-if="showMail && commentMail" class="mail-status">
      {{ tr('Last comment notification') }} · {{ new Date(commentMail.time).toLocaleString() }} · {{ tr(commentMail.status) }}
    </p>
    <MailSettings v-if="showMail" :owner-email="identity.email" />
    <div class="toolbar">
      <n-button v-for="(label,key) in statuses" :key="key" size="small" :type="filter === key ? 'primary' : 'default'" @click="filter=key">
        {{ tr(label) }} · {{ key === 'all' ? rows.length : rows.filter(i => statusOf(i) === key).length }}
      </n-button>
      <n-input v-model:value="query" clearable style="flex:1;min-width:210px" :placeholder="tr('Search name, email, page or text')" />
    </div>
    <n-empty v-if="!busy && !results.length" style="margin:10vh 0" :description="tr('No matching comments')" />
    <article v-for="row in results.slice(0,limit)" :key="row.id">
      <CommentAvatar :name="row.name" :src="/^[1-9]\d{4,11}@qq\.com$/i.test(row.email) && !blocked.has(row.id) ? '/api/comments/avatar/'+row.id : ''"/>
      <div class="body">
        <div class="info">
          <strong>{{ row.name }}</strong>
          <n-tag v-if="row.unread" size="small" type="info">{{tr('New comment')}}</n-tag>
          <span>{{ row.owner ? tr('Owner') : row.email }}</span>
          <a :href="'/#'+row.page" target="_blank" rel="noopener">{{ source(row.page) }}</a>
          <span>{{ new Date(row.created).toLocaleString() }}</span>
          <b :class="statusOf(row)">{{ blocked.has(row.parent) ? tr('Hidden by parent') : tr(statuses[row.status]) }}</b>
        </div>
        <small v-if="row.website">{{ row.website }}</small>
        <blockquote v-if="row.parent">↳ {{ parents.get(row.parent)?.name }} · {{ parents.get(row.parent)?.text }}</blockquote>
        <p>{{ row.text }}</p>
        <div class="info">
          <n-button v-if="!blocked.has(row.id)" size="small" :disabled="busy" @click="replying=row.id; draft=''">{{ tr('Reply') }}</n-button>
          <n-button v-if="row.status !== 'published'" size="small" type="primary" :disabled="busy || blocked.has(row.parent)" @click="moderate(row.id,'published')">{{ tr('Approve') }}</n-button>
          <n-button v-if="row.status !== 'hidden'" size="small" :disabled="busy" @click="moderate(row.id,'hidden')">{{ tr('Hide thread') }}</n-button>
          <n-popconfirm @positive-click="remove(row.id)">
            <template #trigger><n-button size="small" type="error" secondary :disabled="busy">{{ tr('Delete') }}</n-button></template>
            {{ tr('Delete this comment and all its replies?') }}
          </n-popconfirm>
        </div>
        <template v-if="replying === row.id && !blocked.has(row.id)">
          <n-input v-model:value="draft" type="textarea" :maxlength="2000" style="margin:12px 0" :placeholder="tr('Write an owner reply')" />
          <n-space>
            <n-button size="small" type="primary" :disabled="busy || !draft.trim()" @click="reply(row.id)">{{ tr('Reply') }}</n-button>
            <n-button size="small" @click="replying=''">{{ tr('Cancel') }}</n-button>
          </n-space>
        </template>
      </div>
    </article>
    <n-button v-if="results.length>limit" @click="limit+=20">{{ tr('More comments') }}</n-button>
    </template>
  </div>
</template>

<style scoped>
.setup { max-width:540px; margin:5vh auto; border-radius:14px }
.setup p { color:#b4c1dc; margin:18px 0 24px; line-height:1.7 }
.setup h2 {margin:0}
.toolbar,.info {display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.toolbar {margin-bottom:18px}
h2 {margin:0 auto 0 0;font-size:18px}
article {display:flex;gap:14px;padding:18px;margin-bottom:12px;border-radius:12px;background:#111932;border:1px solid #ffffff14}
.body {min-width:0;flex:1;overflow-wrap:anywhere}
.info,small,blockquote {font-size:13px;color:#a6b4d2}
strong {font-size:15px;color:#edf1ff}
a,.published {color:#67dfc6}
.pending {color:#ffca93}
blockquote {margin:10px 0 0;border-left:2px solid #6277a5;padding-left:10px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
p {white-space:pre-wrap}
</style>
