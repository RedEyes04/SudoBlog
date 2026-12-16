<template>
  <div>
    <div class="pg-head"><h2>{{ tr('Friends') }}</h2><n-button type="primary" @click="open(null)">{{ tr('Add link') }}</n-button></div>
    <n-card class="card">
      <n-data-table :columns="cols" :data="store.friends" :loading="store.loading" :bordered="false" size="small" />
    </n-card>

    <n-modal v-model:show="show" preset="card" :title="editing?tr('Edit link'):tr('Add link')" style="width:480px">
      <n-form :model="form" label-placement="top">
        <n-form-item :label="tr('Name')" required><n-input v-model:value="form.name" :placeholder="tr('Site name')" /></n-form-item>
        <n-form-item :label="tr('URL')" required><n-input v-model:value="form.url" placeholder="https://..." /></n-form-item>
        <n-form-item :label="tr('Avatar')"><n-input v-model:value="form.avatar" :placeholder="tr('URL')" /></n-form-item>
        <n-form-item :label="tr('Description')"><n-input v-model:value="form.description" type="textarea" :rows="2" :placeholder="tr('Short description')" /></n-form-item>
        <n-form-item :label="tr('Thumbnail')"><n-input v-model:value="form.thumbnail" :placeholder="tr('URL')" /></n-form-item>
      </n-form>
      <template #footer><n-space><n-button @click="show=false">{{ tr('Cancel') }}</n-button><n-button type="primary" @click="save">{{ editing?tr('Update'):tr('Add') }}</n-button></n-space></template>
    </n-modal>
  </div>
</template>

<script setup lang="ts">
import { tr } from '../i18n'
import { ref, reactive, onMounted, h } from 'vue'
import { NButton, NPopconfirm } from 'naive-ui'
import { useMessage } from 'naive-ui'
import { useFriendsStore, type FriendRecord } from '../stores/friends'

const store = useFriendsStore()
const message = useMessage()
const show = ref(false)
const editing = ref<FriendRecord|null>(null)
const form = reactive({ name:'', url:'', avatar:'', description:'', thumbnail:'' })

function open(f: FriendRecord|null) {
  editing.value = f
  if (f) { form.name=f.name; form.url=f.url; form.avatar=f.avatar; form.description=f.description; form.thumbnail=f.thumbnail }
  else { form.name=''; form.url=''; form.avatar=''; form.description=''; form.thumbnail='' }
  show.value = true
}

async function save() {
  if (!form.name||!form.url) { message.warning(tr('Enter a name and URL')); return }
  try {
    if (editing.value) { await store.updateFriend(editing.value.id,{...form}); message.success(tr('Updated')) }
    else { await store.createFriend({...form}); message.success(tr('Added')) }
    show.value = false
  } catch { }
}

async function del(id:string) { try { await store.deleteFriend(id); message.success(tr('Deleted')) } catch { } }

const cols = [
  { get title() { return tr('Avatar') }, key:'avatar', width:70, render:(r:any)=>h('img',{src:r.avatar,style:{width:'36px',height:'36px',borderRadius:'6px',objectFit:'cover'}}) },
  { get title() { return tr('Name') }, key:'name' },
  { get title() { return tr('URL') }, key:'url', ellipsis:true, render:(r:any)=>h('a',{href:r.url,target:'_blank',style:{color:'#eaeffe',textDecoration:'none'}},r.url) },
  { get title() { return tr('Description') }, key:'description', ellipsis:true },
  { get title() { return tr('Actions') }, key:'actions', width:140, render:(r:any)=>h('div',{style:{display:'flex',gap:'6px'}},[
    h(NButton,{size:'tiny',onClick:()=>open(r)},{default:()=>tr('Edit')}),
    h(NPopconfirm,{onPositiveClick:()=>del(r.id)},{default:()=>tr('Delete this item?'),trigger:()=>h(NButton,{size:'tiny',type:'error'},{default:()=>tr('Delete')})}),
  ])},
]

onMounted(() => store.fetchFriends())
</script>

<style scoped>
.pg-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 18px; }
.pg-head h2 { margin: 0; font-size: 18px; font-weight: 600; color: #eaeffe; }
.card { border-radius: 12px; }
</style>
