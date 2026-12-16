<template>
  <div>
    <div class="pg-head"><h2>Friends</h2><n-button type="primary" @click="open(null)">Add link</n-button></div>
    <n-card class="card">
      <n-data-table :columns="cols" :data="store.friends" :loading="store.loading" :bordered="false" size="small" />
    </n-card>

    <n-modal v-model:show="show" preset="card" :title="editing?'Edit link':'Add link'" style="width:480px">
      <n-form :model="form" label-placement="top">
        <n-form-item label="Name" required><n-input v-model:value="form.name" placeholder="Site name" /></n-form-item>
        <n-form-item label="URL" required><n-input v-model:value="form.url" placeholder="https://..." /></n-form-item>
        <n-form-item label="Avatar"><n-input v-model:value="form.avatar" placeholder="URL" /></n-form-item>
        <n-form-item label="Description"><n-input v-model:value="form.description" type="textarea" :rows="2" placeholder="Short description" /></n-form-item>
        <n-form-item label="Thumbnail"><n-input v-model:value="form.thumbnail" placeholder="URL" /></n-form-item>
      </n-form>
      <template #footer><n-space><n-button @click="show=false">Cancel</n-button><n-button type="primary" @click="save">{{ editing?'Update':'Add' }}</n-button></n-space></template>
    </n-modal>
  </div>
</template>

<script setup lang="ts">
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
  if (!form.name||!form.url) { message.warning('Enter a name and URL'); return }
  try {
    if (editing.value) { await store.updateFriend(editing.value.id,{...form}); message.success('Updated') }
    else { await store.createFriend({...form}); message.success('Added') }
    show.value = false
  } catch { }
}

async function del(id:string) { try { await store.deleteFriend(id); message.success('Deleted') } catch { } }

const cols = [
  { title:'Avatar', key:'avatar', width:70, render:(r:any)=>h('img',{src:r.avatar,style:{width:'36px',height:'36px',borderRadius:'6px',objectFit:'cover'}}) },
  { title:'Name', key:'name' },
  { title:'URL', key:'url', ellipsis:true, render:(r:any)=>h('a',{href:r.url,target:'_blank',style:{color:'#1a1a1a',textDecoration:'none'}},r.url) },
  { title:'Description', key:'description', ellipsis:true },
  { title:'Actions', key:'actions', width:140, render:(r:any)=>h('div',{style:{display:'flex',gap:'6px'}},[
    h(NButton,{size:'tiny',onClick:()=>open(r)},{default:()=>'Edit'}),
    h(NPopconfirm,{onPositiveClick:()=>del(r.id)},{default:()=>'Delete this item?',trigger:()=>h(NButton,{size:'tiny',type:'error'},{default:()=>'Delete'})}),
  ])},
]

onMounted(() => store.fetchFriends())
</script>

<style scoped>
.pg-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 18px; }
.pg-head h2 { margin: 0; font-size: 18px; font-weight: 600; color: #1a1a1a; }
.card { border-radius: 12px; }
</style>
