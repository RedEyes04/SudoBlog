<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useMessage } from 'naive-ui'
import { tr } from '../i18n'
import api from '../api'
import { useConfigStore } from '../stores/config'
import type { GearItem } from '../../types'

const store = useConfigStore()
const message = useMessage()
const items = computed(() => store.config.gear || [])
const categories = computed(() => [
  { value:'electronics', label:tr('Electronics') },{value:'sports',label:tr('Sports')},
  { value:'dev',label:tr('Dev setup') },{value:'other',label:tr('Other')},
])
const selected = ref(-1)
const draft = ref<GearItem>()
const busy = ref(false)
const uploading = ref(false)
function edit(index:number) {
  selected.value = index
  draft.value = index < 0 ? { category:'electronics',name:'',specs:'',notes:'',image:'',link:'' } : {...items.value[index]}
}
async function upload(event:Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  const target = draft.value
  if (!file || !target) return
  input.value = ''
  const body = new FormData()
  body.append('file', file)
  uploading.value = true
  try {
    const {data} = await api.post('/upload',body)
    target.image = data.url
  } catch { /* API reports errors */ }
  finally { uploading.value = false }
}
async function persist(next:GearItem[]) {
  busy.value = true
  try {
    await store.updateConfig({gear:next})
    draft.value = undefined
    message.success(tr('Saved'))
  } catch { /* keep draft for retry */ }
  finally { busy.value = false }
}
function save() {
  if (!draft.value || busy.value || uploading.value) return
  const item = {...draft.value}
  item.name = item.name.trim()
  item.image = item.image.trim()
  item.link = item.link.trim()
  if (!item.name) return message.warning(tr('Enter a name'))
  const next = [...items.value]
  next[selected.value < 0 ? next.length : selected.value] = item
  void persist(next)
}
onMounted(()=>store.fetchConfig())
</script>

<template>
  <header><h2>{{tr('Gear')}} · {{items.length}}</h2>
    <a href="/#/gear" target="_blank" rel="noopener">{{tr('View gear')}} ↗</a>
    <n-button type="primary" :disabled="store.loading || busy" @click="edit(-1)">{{tr('Add gear')}}</n-button>
  </header>
  <section v-for="(g,i) in items" :key="i">
    <img v-if="g.image" :src="g.image" alt="" loading="lazy"/>
    <div><strong>{{g.name}}</strong><p>{{categories.find(c=>c.value===g.category)?.label}} · {{g.specs}}</p></div>
    <n-button size="small" :disabled="busy" @click="edit(i)">{{tr('Edit')}}</n-button>
    <n-popconfirm @positive-click="persist(items.filter((_,j)=>j!==i))">
      <template #trigger><n-button size="small" :disabled="busy" type="error" ghost>{{tr('Delete')}}</n-button></template>
      {{tr('Delete this item?')}}
    </n-popconfirm>
  </section>
  <n-modal :show="!!draft" preset="card" :title="tr('Gear')" style="width:min(94vw,560px)" :mask-closable="false" @close="draft=undefined">
    <n-form v-if="draft" label-placement="top" size="small">
      <n-form-item :label="tr('Category')"><n-select v-model:value="draft.category" :options="categories"/></n-form-item>
      <n-form-item :label="tr('Name')" required><n-input v-model:value="draft.name"/></n-form-item>
      <n-form-item :label="tr('Specifications')"><n-input v-model:value="draft.specs"/></n-form-item>
      <n-form-item :label="tr('Personal notes')"><n-input v-model:value="draft.notes" type="textarea" :rows="3"/></n-form-item>
      <n-form-item :label="tr('Product link')"><n-input v-model:value="draft.link"/></n-form-item>
      <n-form-item :label="tr('Image URL')"><n-input v-model:value="draft.image"/></n-form-item>
      <label>{{tr('Upload image')}} <input type="file" accept="image/*" :disabled="uploading" @change="upload"/></label>
      <img v-if="draft.image" :src="draft.image" alt=""/>
      <n-space justify="end"><n-button @click="draft=undefined">{{tr('Cancel')}}</n-button>
        <n-button type="primary" :loading="busy || uploading" @click="save">{{tr('Save')}}</n-button></n-space>
    </n-form>
  </n-modal>
</template>
<style scoped>
header,section{display:flex;gap:12px;align-items:center;flex-wrap:wrap}
header{margin-bottom:18px}
header a{color:#71f3d9;text-decoration:none;margin-left:auto}
section{padding:12px;background:#131b30;margin:8px 0;border-radius:7px}
section div{flex:1;min-width:110px;overflow-wrap:anywhere}
p{color:#9eb0d3;font-size:13px}
img{width:64px;height:64px;object-fit:contain;display:block}
input{max-width:100%}
</style>
