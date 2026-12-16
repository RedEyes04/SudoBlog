<template>
  <div class="editor-root">
    <!-- Top bar -->
    <div class="etop">
      <h2 class="etop-title">{{ isEdit ? tr('Edit post') : tr('New post') }}</h2>
      <n-space :size="8">
        <n-button v-if="id" @click="showVersions">{{ tr('History') }}</n-button>
        <n-button :type="source?'primary':'default'" @click="toggleSource">{{source?tr('Rich text'):'Markdown'}}</n-button>
        <n-button v-if="!source" text @click="focusMode = true">
          <template #icon><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" width="17" height="17"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg></template>
          {{ tr('Focus mode') }}
        </n-button>
        <n-button @click="save('draft')" :loading="saving&&form.status==='draft'">{{ tr('Save draft') }}</n-button>
        <n-button type="primary" @click="save('publish')" :loading="saving&&form.status==='publish'">{{ tr('Publish') }}</n-button>
      </n-space>
    </div>

    <div class="recovery" v-if="recovery">
      <span>{{ tr('Local draft ·') }} {{new Date(recovery.time).toLocaleString()}}</span>
      <n-button size="small" @click="recover">{{ tr('Restore') }}</n-button>
      <n-button size="small" @click="discard">{{ tr('Discard') }}</n-button>
    </div>
    <div v-else class="saved" role="status">{{ saveInfo }}</div>
    <n-modal v-model:show="versionsOpen" preset="card" :title="tr('Previous saves')" style="width:min(92vw,540px)">
      <p>{{ tr('Load a revision into the editor. The live post only changes when you save.') }}</p>
      <p v-if="!versions.length">{{ tr('No previous saves.') }}</p>
      <button class="revision" v-for="v in versions" :key="v.time" @click="loadVersion(v)">
        {{new Date(v.time).toLocaleString()}} · {{v.meta.title}} ↶
      </button>
    </n-modal>
    <!-- Body -->
    <div class="ebody">
      <div class="emain">
        <div class="ecard">
          <input class="etitle" v-model="form.title" :placeholder="tr('Post title')" />
          <div class="emeta">
            <input class="esub" v-model="form.subtitle" :placeholder="tr('Subtitle (optional)')" />
            <span class="ediv"></span>
            <n-date-picker v-model:formatted-value="form.date" type="date" size="small" value-format="yyyy-MM-dd" style="width:132px" />
            <n-radio-group v-model:value="form.status" size="small">
              <n-radio-button value="draft">{{ tr('Draft') }}</n-radio-button>
              <n-radio-button value="publish">{{ tr('Publish') }}</n-radio-button>
            </n-radio-group>
          </div>

          <div v-if="source" class="split">
            <textarea v-model="form.content" :aria-label="tr('Markdown source')" :placeholder="tr('Write Markdown…')" @input="contentEdited=true"/>
            <article class="econtent" :aria-label="tr('Live preview')" v-html="preview"/>
          </div>
          <div class="earea" v-else-if="editor">
            <div class="etools">
              <button v-for="b in tools" :key="b.t" class="tbtn" :class="{ on: active(b) }" :title="b.t" @click="run(b)" type="button" v-html="b.i"></button>
              <span class="tgap"></span>
              <button class="tbtn" :title="tr('Image')" @click="imgOpen" type="button">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" width="16" height="16"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
              </button>
            </div>
            <editor-content :editor="editor" class="econtent" />
          </div>
        </div>
      </div>

      <div class="eside">
        <div class="sbox"><div class="slabel">{{ tr('Cover') }}</div><n-input v-model:value="form.cover" :placeholder="tr('Image URL')" size="small" /><img v-if="form.cover" :src="form.cover" class="simg" /></div>
        <div class="sbox"><div class="slabel">{{ tr('Tags') }}</div><n-select v-model:value="form.tags" multiple filterable tag :placeholder="tr('Add tags')" size="small" :options="[]" /></div>
        <div class="sbox"><div class="slabel">{{ tr('Summary') }}</div><n-input v-model:value="form.summary" type="textarea" :rows="3" :placeholder="tr('Post summary…')" size="small" /></div>
      </div>
    </div>

    <!-- Focus -->
    <div v-if="focusMode" class="focus">
      <div class="fbar">
        <span class="flabel">{{ tr('Focus mode') }}</span>
        <n-space :size="8">
          <n-button @click="save('draft')" :loading="saving&&form.status==='draft'" size="small">{{ tr('Save draft') }}</n-button>
          <n-button type="primary" @click="save('publish')" :loading="saving&&form.status==='publish'" size="small">{{ tr('Publish') }}</n-button>
          <n-button text size="small" @click="focusMode=false">{{ tr('Exit') }}</n-button>
        </n-space>
      </div>
      <input class="ftitle" v-model="form.title" :placeholder="tr('Post title')" />
      <div class="earea farea" v-if="editor">
        <div class="etools">
          <button v-for="b in tools" :key="b.t" class="tbtn" :class="{ on: active(b) }" :title="b.t" @click="run(b)" type="button" v-html="b.i"></button>
          <span class="tgap"></span>
          <button class="tbtn" :title="tr('Image')" @click="imgOpen" type="button">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" width="16" height="16"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
          </button>
        </div>
        <editor-content :editor="editor" class="econtent" />
      </div>
    </div>

    <!-- Image modal -->
    <n-modal v-model:show="imgShow" preset="card" :title="tr('Insert image')" style="width:420px">
      <n-tabs v-model:value="imgTab" type="segment" size="small">
        <n-tab-pane name="upload" :tab="tr('Upload')">
          <n-upload
            :action="uploadUrl"
            :headers="uploadHeaders"
            :on-finish="imgUploaded"
            :show-file-list="false"
            accept="image/*"
            response-type="json"
          >
            <n-button>{{ tr('Choose file') }}</n-button>
          </n-upload>
        </n-tab-pane>
        <n-tab-pane name="url" :tab="tr('URL')">
          <n-input v-model:value="imgUrl" placeholder="https://..." @keyup.enter="imgInsert" />
        </n-tab-pane>
      </n-tabs>
      <template #footer><n-space><n-button @click="imgShow=false">{{ tr('Cancel') }}</n-button><n-button v-if="imgTab==='url'" type="primary" @click="imgInsert">{{ tr('Insert') }}</n-button></n-space></template>
    </n-modal>
  </div>
</template>

<script setup lang="ts">
import { tr } from '../i18n'
import { ref, reactive, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { useMessage } from 'naive-ui'
import { useEditor, EditorContent } from '@tiptap/vue-3'
import StarterKit from '@tiptap/starter-kit'
import Image from '@tiptap/extension-image'
import DOMPurify from 'dompurify'
import { marked } from 'marked'
import Placeholder from '@tiptap/extension-placeholder'
import api from '../api'
import { usePostsStore } from '../stores/posts'

const props = defineProps<{ id?: string }>()
const router = useRouter()
const posts = usePostsStore()
const message = useMessage()
const isEdit = computed(() => !!props.id)
const saving = ref(false)
const focusMode = ref(false)
let contentEdited = false

const form = reactive({
  title:'', subtitle:'', content:'', tags:[] as string[],
  cover:'', status:'draft' as 'publish'|'draft',
  date: new Date().toISOString().slice(0,10), summary:'',
})

const source = ref(!props.id)
const preview = computed(() => DOMPurify.sanitize(marked.parse(form.content,{async:false,breaks:true,gfm:true}),{
  USE_PROFILES:{html:true},FORBID_TAGS:['style','form','button'],FORBID_ATTR:['style','name'],
}))
function syncRich() { editor.value?.commands.setContent(preview.value,{emitUpdate:false}) }
function toggleSource() {
  source.value = !source.value
  if (!source.value) syncRich()
}
type Draft = { time:number, form:typeof form, source:boolean }
type Revision = {time:number,content:string,meta:Partial<typeof form>}
const versionsOpen = ref(false)
const versions = ref<Revision[]>([])
async function showVersions() {
  const {data} = await api.get('/archive/versions/'+encodeURIComponent(props.id!))
  versions.value = data
  versionsOpen.value = true
}
function loadVersion(v:Revision) {
  if (dirty && !confirm(tr('Replace unsaved changes in this editor?'))) return
  const m = v.meta
  Object.assign(form,{title:m.title || '',subtitle:m.subtitle || '',content:v.content,cover:m.cover || '',
    summary:m.summary || '',date:m.date?.slice(0,10)||form.date,tags:m.tags || [],status:m.status || 'draft'})
  contentEdited = true
  source.value = true
  versionsOpen.value = false
  schedule()
}
const key = 'sudo-editor:'+(props.id ? 'post/'+props.id : 'new')
const saveInfo = ref('')
const recovery = ref<Draft>()
let ready = false
let dirty = false
let timer = 0
function storeDraft() {
  clearTimeout(timer)
  if (!dirty || recovery.value) return
  try {
    localStorage.setItem(key, JSON.stringify({time:Date.now(),form,source:source.value}))
    saveInfo.value = tr('Saved locally · ')+new Date().toLocaleTimeString()
  } catch { saveInfo.value = tr('Local save unavailable. Save your work before leaving.') }
}
function schedule() {
  if (!ready) return
  dirty = true
  clearTimeout(timer)
  saveInfo.value = tr('Saving locally…')
  timer = window.setTimeout(storeDraft,700)
}
watch(form,schedule,{flush:'sync'})
function recover() {
  if (!recovery.value || (dirty && !confirm(tr('Replace your current changes with the local draft?')))) return
  Object.assign(form,recovery.value.form)
  source.value = recovery.value.source
  contentEdited = true
  recovery.value = undefined
  if (!source.value) syncRich()
  schedule()
}
function discard() {
  recovery.value = undefined
  localStorage.removeItem(key)
  if (dirty) storeDraft()
}

const editor = useEditor({
  extensions: [StarterKit,Image.configure({inline:false}),Placeholder.configure({placeholder:tr('Start writing…')})],
  content:'',
  onUpdate: ({ editor }) => {
    contentEdited = true
    form.content = editor.getHTML()
  },
  editorProps: {
    handlePaste: (_view, event) => {
      const text = event.clipboardData?.getData('text/plain') || ''
      const imgMatch = text.trim().match(/^!\[[^\]]*\]\((https?:\/\/\S+)\)$/)
      if (imgMatch) {
        editor.value?.chain().focus().setImage({ src: imgMatch[1] }).run()
        return true
      }
      const urlMatch = text.match(/^(https?:\/\/\S+\.(?:png|jpg|jpeg|gif|webp|svg))$/i)
      if (urlMatch) {
        editor.value?.chain().focus().setImage({ src: urlMatch[1] }).run()
        return true
      }
      return false
    },
    handleDrop: (_view, event) => {
      const files = event.dataTransfer?.files
      if (files?.length) {
        for (const f of files) {
          if (f.type.startsWith('image/')) {
            const fd = new FormData(); fd.append('file', f)
            api.post('/upload', fd)
              .then(({ data }) => editor.value?.chain().focus().setImage({ src: data.url }).run())
              .catch(() => { /* API interceptor displays the upload error */ })
          }
        }
        return true
      }
      return false
    },
  },
})

const svg = (d:string)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" width="16" height="16">${d}</svg>`

const tools = [
  { get t() { return tr('Bold') },     i:svg('<path d="M6 4h8a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6zM6 12h9a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z"/>'),           fn:(e:any)=>e.chain().focus().toggleBold().run(),            on:(e:any)=>e.isActive('bold') },
  { get t() { return tr('Italic') },     i:svg('<line x1="19" y1="4" x2="10" y2="4"/><line x1="14" y1="20" x2="5" y2="20"/><line x1="15" y1="4" x2="9" y2="20"/>'), fn:(e:any)=>e.chain().focus().toggleItalic().run(),          on:(e:any)=>e.isActive('italic') },
  { get t() { return tr('Strikethrough') },   i:svg('<path d="M17.3 4.9c-2.3-.6-4.4-1-6.2-.9-2.7 0-5.3.7-5.3 3.6 0 3.6 6.2 3.6 6.2 6.4 0 2.5-2.9 3.3-5.5 3L4.8 17"/><line x1="3" y1="12" x2="21" y2="12"/>'), fn:(e:any)=>e.chain().focus().toggleStrike().run(), on:(e:any)=>e.isActive('strike') },
  {},
  { get t() { return tr('Heading 1') },    i:svg('<path d="M4 12h8M4 18V6m8 12V6m5 12.5V7l-3 2"/>'),               fn:(e:any)=>e.chain().focus().toggleHeading({level:1}).run(), on:(e:any)=>e.isActive('heading',{level:1}) },
  { get t() { return tr('Heading 2') },    i:svg('<path d="M4 12h8M4 18V6m8 12V6m5 12.5v-7l-5 5"/>'),               fn:(e:any)=>e.chain().focus().toggleHeading({level:2}).run(), on:(e:any)=>e.isActive('heading',{level:2}) },
  {},
  { get t() { return tr('Quote') },     i:svg('<path d="M3 21c3 0 7-1 7-8V5c0-1.25-.756-2-2-2H4c-1.25 0-2 .75-2 2v6c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2v3c0 1 0 1 1 1zm12 0c3 0 7-1 7-8V5c0-1.25-.757-2-2-2h-4c-1.25 0-2 .75-2 2v6c0 1.25.75 2 2 2h.75c0 2.25.25 4-2.75 4v3c0 1 0 1 1 1z"/>'), fn:(e:any)=>e.chain().focus().toggleBlockquote().run(), on:(e:any)=>e.isActive('blockquote') },
  { get t() { return tr('Bullet list') }, i:svg('<circle cx="6" cy="6" r="1.5"/><circle cx="6" cy="12" r="1.5"/><circle cx="6" cy="18" r="1.5"/><line x1="10" y1="6" x2="20" y2="6"/><line x1="10" y1="12" x2="20" y2="12"/><line x1="10" y1="18" x2="20" y2="18"/>'), fn:(e:any)=>e.chain().focus().toggleBulletList().run(), on:(e:any)=>e.isActive('bulletList') },
  { get t() { return tr('Numbered list') }, i:svg('<line x1="10" y1="6" x2="20" y2="6"/><line x1="10" y1="12" x2="20" y2="12"/><line x1="10" y1="18" x2="20" y2="18"/><path d="M4 16v-4l.5.5M6 4v4H4"/>'), fn:(e:any)=>e.chain().focus().toggleOrderedList().run(), on:(e:any)=>e.isActive('orderedList') },
  { get t() { return tr('Code block') },     i:svg('<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>'),    fn:(e:any)=>e.chain().focus().toggleCodeBlock().run(),         on:(e:any)=>e.isActive('codeBlock') },
  { get t() { return tr('URL') },     i:svg('<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>'), fn:(e:any)=>{const u=prompt(tr('Link URL'));if(u)e.chain().focus().setLink({href:u}).run()}, on:(e:any)=>e.isActive('link') },
  {},
  { get t() { return tr('Divider') },   i:svg('<line x1="4" y1="12" x2="20" y2="12"/><polyline points="8 8 4 12 8 16"/><polyline points="16 8 20 12 16 16"/>'), fn:(e:any)=>e.chain().focus().setHorizontalRule().run(), on:()=>false },
  { get t() { return tr('Undo') },     i:svg('<polyline points="1 10 10 10 10 1"/><path d="M10 10c0-5 4.5-9 10-9"/>'),         fn:(e:any)=>e.chain().focus().undo().run(),                   on:()=>false },
  { get t() { return tr('Redo') },     i:svg('<polyline points="23 10 14 10 14 1"/><path d="M14 10c0-5-4.5-9-10-9"/>'),       fn:(e:any)=>e.chain().focus().redo().run(),                   on:()=>false },
]

function active(b:any) { return b.on && editor.value ? b.on(editor.value) : false }
function run(b:any) { if (b.fn && editor.value) b.fn(editor.value) }

const imgShow = ref(false), imgUrl = ref(''), imgTab = ref('upload')
const uploadUrl = '/api/upload'
const uploadHeaders = computed(() => ({ Authorization: `Bearer ${localStorage.getItem('admin_token')||''}` }))
function imgOpen(){ imgUrl.value=''; imgTab.value='upload'; imgShow.value=true }
function imgInsert(){ if(imgUrl.value&&editor.value){ editor.value.chain().focus().setImage({src:imgUrl.value}).run(); imgShow.value=false } }
function imgUploaded({ event }: any) {
  // Naive UI passes the XHR event; response is on event.target
  const response = event?.target?.response
  let data = response
  if (typeof response === 'string') {
    try { data = JSON.parse(response) } catch { message.error(tr('Invalid response from image upload')); return }
  }
  if (data?.url && editor.value) {
    editor.value.chain().focus().setImage({ src: data.url }).run()
    imgShow.value = false
  }
}

async function save(status:'publish'|'draft') {
  if(!form.title.trim()){ message.warning(tr('Enter a post title')); return }
  if (saving.value || posts.loading) return
  saving.value=true; form.status=status
  try {
    // Leave the original Markdown on disk when only editing metadata.
    const p = {
      title: form.title.trim(), tags: form.tags, cover: form.cover, status,
      date: form.date, subtitle: form.subtitle, summary: form.summary,
      ...(!isEdit.value || contentEdited ? { content: form.content } : {}),
    }
    if(isEdit.value&&props.id){ await posts.updatePost(props.id,p); message.success(tr('Updated')) }
    else { await posts.createPost(p); message.success(tr('Created')) }
    dirty = false
    discard()
    router.push('/posts')
  }catch{}finally{saving.value=false}
}

onMounted(async()=>{
  if(props.id){ const p=await posts.fetchPost(props.id)
    if(p){
      form.title=p.title;form.tags=p.meta.tags||[];form.cover=p.meta.cover||'';form.status=p.meta.status;form.date=p.meta.date||form.date;form.subtitle=p.meta.subtitle||'';form.summary=p.meta.summary||''
      form.content = p.content || ''
      source.value = !form.content.trim().startsWith('<')
      if (!source.value) syncRich()
    }
  }
  try {
    const cached = JSON.parse(localStorage.getItem(key) || 'null')
    if (cached?.form && typeof cached.form.content === 'string') recovery.value = cached
  } catch { /* Local drafts may be unavailable */ }
  ready = true
  window.addEventListener('pagehide',storeDraft)
})

onBeforeUnmount(()=>{
  storeDraft()
  window.removeEventListener('pagehide',storeDraft)
  editor.value?.destroy()
})
</script>

<style scoped>
.etitle,.esub{background:transparent}
.saved,.recovery{color:#78e5d6;font-size:12px;margin:0 0 8px;min-height:20px}
.recovery{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.revision{display:block;width:100%;text-align:left;padding:14px 0;color:#8af0db;background:none;border:none;border-bottom:1px solid #394461;cursor:pointer}
.split{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));flex:1;min-height:0;gap:12px}
.split textarea,.split article{color:#dce6fa;outline-color:#71f3d9;border:1px solid #303956;padding:16px;border-radius:6px;background:#0b1023;line-height:1.8;overflow:auto;resize:none;overflow-wrap:anywhere}
.split textarea{font:14px/1.75 var(--font)}
.split article{font-size:15px}
.split article :deep(a){color:#88e5dd}
@media(max-width:1080px){.split{height:60dvh;flex:none}}
@media(max-width:760px){.split{grid-template-columns:minmax(0,1fr);grid-template-rows:1fr 1fr;height:84dvh}}

.editor-root { display: flex; flex-direction: column; height: calc(100vh - 100px); }
.etop { display: flex; flex-wrap: wrap; gap: 8px; justify-content: space-between; align-items: center; margin-bottom: 12px; flex-shrink: 0; }
.etop-title { font-size: 17px; font-weight: 600; margin: 0; color: #eaeffe; }
.ebody { flex: 1; display: flex; gap: 16px; min-height: 0; }
.emain { flex: 1; min-width: 0; }
.ecard { background: #111931; border: 1px solid rgba(0,0,0,0.05); border-radius: 10px; padding: 20px 24px; display: flex; flex-direction: column; height: 100%; }
.etitle { border: none; outline: none; font-size: 26px; font-weight: 700; color: #eaeffe; font-family: inherit; width: 100%; margin-bottom: 6px; }
.etitle::placeholder { color: #ccc; }
.emeta { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-bottom: 14px; }
.esub { min-width: min(100%, 150px); border: none; outline: none; font-size: 14px; color: #a9bbdc; font-family: inherit; flex: 1; }
.esub::placeholder { color: #ccc; }
.ediv { width: 1px; height: 16px; background: rgba(0,0,0,0.08); margin: 0 2px; }

.earea { flex: 1; display: flex; flex-direction: column; border: 1px solid rgba(0,0,0,0.06); border-radius: 6px; overflow: hidden; min-height: 0; }
.etools { display: flex; flex-wrap: wrap; align-items: center; gap: 1px; padding: 4px 8px; background: #1b2543; border-bottom: 1px solid rgba(0,0,0,0.04); flex-shrink: 0; }
.tbtn { display: inline-flex; align-items: center; justify-content: center; width: 30px; height: 28px; border: none; border-radius: 4px; background: none; cursor: pointer; color: #a6b6d6; }
.tbtn:hover { background: rgba(0,0,0,0.04); color: #dae5ff; }
.tbtn.on { background: rgba(0,0,0,0.06); color: #79edd5; }
.tgap { flex: 1; }

.econtent { flex: 1; overflow-y: auto; padding: 20px 24px; }
.econtent :deep(.ProseMirror) { outline: none; min-height: 300px; font-size: 16px; line-height: 1.85; color: #e2e9ff; }
.econtent :deep(.ProseMirror p.is-editor-empty:first-child::before) { content: attr(data-placeholder); color: #bbb; float: left; height: 0; pointer-events: none; }
.econtent :deep(h1) { font-size: 1.7em; margin: 0.7em 0 0.3em; font-weight: 700; }
.econtent :deep(h2) { font-size: 1.3em; margin: 0.6em 0 0.2em; font-weight: 600; }
.econtent :deep(blockquote) { border-left: 2px solid #ddd; padding-left: 14px; color: #afbfdf; margin: 0.8em 0; }
.econtent :deep(pre) { background: #060919; color: #ddd; padding: 14px 18px; border-radius: 6px; font-size: 13.5px; overflow-x: auto; }
.econtent :deep(code) { background: rgba(0,0,0,0.03); padding: 1px 4px; border-radius: 3px; font-size: 0.9em; }
.econtent :deep(pre code) { background: none; padding: 0; }
.econtent :deep(img) { max-width: 100%; border-radius: 6px; }
.econtent :deep(ul), .econtent :deep(ol) { padding-left: 1.5em; }
.econtent :deep(hr) { border: none; border-top: 1px solid rgba(0,0,0,0.08); margin: 1.2em 0; }
.econtent :deep(p) { margin: 0.4em 0; }

.eside { width: 220px; flex-shrink: 0; display: flex; flex-direction: column; gap: 10px; overflow-y: auto; }
.sbox { background: #111931; border: 1px solid rgba(0,0,0,0.05); border-radius: 10px; padding: 14px; }
.slabel { font-size: 11px; font-weight: 600; color: #a6b6d6; margin-bottom: 8px; letter-spacing: 0.5px; }
.simg { margin-top: 8px; border-radius: 6px; width: 100%; }

/* Focus */
.focus { position: fixed; inset: 0; z-index: 1000; background: #0a1021; display: flex; flex-direction: column; }
.fbar { display: flex; align-items: center; justify-content: space-between; height: 46px; padding: 0 20px; border-bottom: 1px solid rgba(0,0,0,0.05); flex-shrink: 0; }
.flabel { font-size: 13px; color: #a6b6d6; }
.ftitle { border: none; outline: none; background: none; font-size: 30px; font-weight: 700; padding: 28px 64px 12px; color: #eaeffe; font-family: inherit; flex-shrink: 0; }
.ftitle::placeholder { color: #ccc; }
.farea { margin: 0 64px; flex: 1; border-top: 1px solid rgba(0,0,0,0.04); }
.farea .econtent :deep(.ProseMirror) { font-size: 18px; line-height: 1.9; max-width: 800px; }
.farea .econtent { padding: 28px 0; }

@media (max-width: 1080px) {
  .editor-root { height: auto; min-height: calc(100dvh - 100px); }
  .ebody { flex-direction: column; }
  .ecard { min-height: 60dvh; }
  .eside { width: 100%; flex-direction: row; flex-wrap: wrap; }
  .sbox { flex: 1 1 160px; min-width: 0; }
}
@media (max-width: 760px) {
  .etop-title, .ediv, .flabel { display: none; }
  .ecard { padding: 14px 10px; }
  .esub { flex-basis: 100%; }
  .emeta { column-gap: 6px; }
  .etitle { font-size: 22px; }
  .ftitle { padding: 14px 16px; font-size: 24px; }
  .fbar { padding: 0 12px; }
  .farea { margin: 0 12px; }
}
</style>
