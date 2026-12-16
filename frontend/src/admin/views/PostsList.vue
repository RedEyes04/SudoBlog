<template>
  <div>
    <div class="pg-head">
      <h2>{{ tr('Posts') }}</h2>
      <div class="pg-head-actions">
        <n-button @click="openImport">{{ tr('Import') }}</n-button>
        <n-button type="primary" @click="$router.push('/editor')">{{ tr('New post') }}</n-button>
      </div>
    </div>
    <n-card class="card">
      <p class="pin-note">{{ tr('Pinned posts appear first in the public library once published.') }} <a href="/#/posts" target="_blank" rel="noopener">{{tr('View library')}} ↗</a></p>
      <n-data-table :columns="cols" :data="posts.posts" :loading="posts.loading" :bordered="false" size="small" />
    </n-card>

    <!-- Import modal -->
    <n-modal v-model:show="showImport" preset="card" :title="tr('Import a Markdown post')" style="width:520px" :mask-closable="false">
      <n-form label-placement="top" size="small">
        <n-form-item :label="tr('Markdown file')">
          <input ref="fileInput" type="file" accept=".md,.markdown,text/markdown" style="display:none" @change="onFilePicked" />
          <n-space align="center">
            <n-button @click="($refs.fileInput as HTMLInputElement).click()">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="15" height="15" style="margin-right:5px;vertical-align:-2px"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
              {{ pickedFile ? pickedFile.name : tr('Choose .md file') }}
            </n-button>
            <n-button v-if="pickedFile" type="primary" :loading="importing" @click="doImport">
              {{ tr('Import and edit') }}
            </n-button>
          </n-space>
        </n-form-item>
      </n-form>
      <div class="import-hint">{{ tr('Imported posts are saved as drafts for review before publishing.') }}</div>
    </n-modal>
  </div>
</template>

<script setup lang="ts">
import { tr } from '../i18n'
import { onMounted, ref, h } from 'vue'
import { useRouter } from 'vue-router'
import { NButton, NTag, NPopconfirm, NModal, NForm, NFormItem, NSpace } from 'naive-ui'
import { useMessage } from 'naive-ui'
import { usePostsStore } from '../stores/posts'

const router = useRouter()
const posts = usePostsStore()
const message = useMessage()

const showImport = ref(false)
const importing = ref(false)
const pickedFile = ref<File | null>(null)
const fileInput = ref<HTMLInputElement | null>(null)

function openImport() {
  pickedFile.value = null
  showImport.value = true
}

function onFilePicked(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (file) pickedFile.value = file
}

async function doImport() {
  if (!pickedFile.value) return
  importing.value = true
  try {
    const formData = new FormData()
    formData.append('file', pickedFile.value)
    formData.append('status', 'draft')
    const token = localStorage.getItem('admin_token')
    const res = await fetch('/api/posts/import', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token || ''}` },
      body: formData,
    })
    if (!res.ok) {
      const err = await res.json()
      throw new Error(err.error || tr('Import failed'))
    }
    const data = await res.json()
    message.success(tr('Imported as a draft'))
    showImport.value = false
    posts.fetchPosts()
    // Jump to editor so user can review and publish
    router.push(`/editor/${data.id}`)
  } catch (e: any) {
    message.error(e.message || tr('Import failed'))
  } finally {
    importing.value = false
  }
}

async function del(id: string) {
  try { await posts.deletePost(id); message.success(tr('Deleted')) } catch { }
}

async function pin(id: string, pinned: boolean) {
  try {
    await posts.togglePin(id, !pinned)
    try { localStorage.setItem('sudo-pin-updated',String(Date.now())) } catch { /* Refresh on focus */ }
    message.success(pinned ? tr('Unpinned') : tr('Pinned'))
  } catch { }
}

const cols = [
  { title:'', key:'pinned', width:96, render:(r:any)=>r.pinned ? h(NTag,{type:'warning',size:'small'},{default:()=> '★ '+tr('Pinned')}) : '' },
  { get title() { return tr('Title') }, key:'title', ellipsis:true },
  { get title() { return tr('Date') }, key:'date', width:130 },
  { get title() { return tr('Status') }, key:'status', width:90, render:(r:any)=>h(NTag,{type:r.status==='publish'?'success':'default',size:'small',bordered:false},{default:()=>r.status==='publish'?tr('Published'):tr('Draft')}) },
  { get title() { return tr('Actions') }, key:'actions', width:220, render:(r:any)=>h('div',{style:{display:'flex',gap:'6px'}},[
    h(NButton,{size:'tiny',onClick:()=>pin(r.id, r.pinned)},{default:()=>r.pinned?tr('Unpin'):tr('Pin')}),
    h(NButton,{size:'tiny',onClick:()=>router.push('/editor/'+r.id)},{default:()=>tr('Edit')}),
    h(NPopconfirm,{onPositiveClick:()=>del(r.id)},{default:()=>tr('Delete this item?'),trigger:()=>h(NButton,{size:'tiny',type:'error'},{default:()=>tr('Delete')})}),
  ])},
]

onMounted(() => posts.fetchPosts())
</script>

<style scoped>
.pg-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 18px; }
.pg-head h2 { margin: 0; font-size: 18px; font-weight: 600; color: #eaeffe; }
.pg-head-actions { display: flex; gap: 10px; }
.pin-note {margin:0 0 14px;color:#aeb9d6;font-size:13px}
.pin-note a{color:#ffda88}
.card { border-radius: 12px; }
.hint { font-size: 11px; color: #a6b6d6; margin-top: 4px; display: block; }
.import-hint { font-size: 12px; color: #a6b6d6; text-align: center; padding-top: 4px; }
</style>
