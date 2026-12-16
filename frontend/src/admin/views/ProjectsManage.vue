<template>
  <div>
    <div class="pg-head">
      <h2>{{ tr('Projects') }}</h2>
      <n-button type="primary" @click="openCreate">{{ tr('New project') }}</n-button>
    </div>

    <span class="visibility-note">{{ tr('All projects appear on the Projects page automatically. Pinning only changes their order and highlight.') }}</span>
    <a class="preview" href="/#/projects" target="_blank" rel="noopener">{{ tr('View projects') }} ↗</a>
    <n-data-table :scroll-x="870" :columns="columns" :data="projects" :bordered="false" :single-line="false" class="table" />

    <!-- Create/Edit Modal -->
    <n-modal v-model:show="showModal" preset="card" :title="editingId ? tr('Edit project') : tr('New project')" style="max-width:640px">
      <n-form label-placement="top" size="small">
        <n-grid :cols="2" :x-gap="12">
          <n-gi><n-form-item :label="tr('Project name')" required><n-input v-model:value="form.name" /></n-form-item></n-gi>
          <n-gi><n-form-item :label="tr('URL')" required><n-input v-model:value="form.link" placeholder="https://github.com/..." /></n-form-item></n-gi>
        </n-grid>
        <n-checkbox v-model:checked="form.pinned">{{ tr('Pin to the top of Projects') }}</n-checkbox>
        <n-form-item :label="tr('Description')" required><n-input v-model:value="form.description" type="textarea" :rows="2" /></n-form-item>
        <n-grid :cols="2" :x-gap="12">
          <n-gi>
            <n-form-item :label="tr('Stack')">
              <n-select
                v-model:value="form.tech"
                multiple
                tag
                filterable
                :placeholder="tr('Select or add technologies')"
                :options="techOptions"
              />
            </n-form-item>
          </n-gi>
          <n-gi><n-form-item :label="tr('GitHub repository')"><n-input v-model:value="form.githubRepo" placeholder="owner/repository" /></n-form-item></n-gi>
        </n-grid>
        <n-form-item :label="tr('Project image')">
          <n-space align="center" :size="12">
            <n-upload
              :action="uploadUrl"
              :headers="uploadHeaders"
              :on-finish="onImageUploaded"
              :show-file-list="false"
              accept="image/*"
              response-type="json"
            >
              <n-button size="small">{{ tr('Upload image') }}</n-button>
            </n-upload>
            <n-input v-model:value="form.image" :placeholder="tr('Or enter an image URL')" style="flex:1" />
            <img v-if="form.image" :src="form.image" class="img-preview" />
          </n-space>
        </n-form-item>
      </n-form>
      <template #footer>
        <n-space justify="end">
          <n-button @click="showModal = false">{{ tr('Cancel') }}</n-button>
          <n-button type="primary" :loading="saving" @click="save">{{ tr('Save') }}</n-button>
        </n-space>
      </template>
    </n-modal>
  </div>
</template>

<script setup lang="ts">
import { tr } from '../i18n'
import { ref, reactive, onMounted, h, computed } from 'vue'
import { useMessage, NButton, NTag, NPopconfirm } from 'naive-ui'
import api from '../api'

interface Project {
  id: string
  pinned?: boolean
  name: string
  description: string
  tech: string[]
  link: string
  image?: string
  githubRepo?: string
  language?: string
}

const message = useMessage()
const projects = ref<Project[]>([])
const showModal = ref(false)
const editingId = ref('')
const saving = ref(false)

const form = reactive({
  pinned: false,
  name: '',
  description: '',
  tech: [] as string[],
  link: '',
  image: '',
  githubRepo: '',
})

const uploadUrl = '/api/upload'
const uploadHeaders = computed(() => ({
  Authorization: `Bearer ${localStorage.getItem('admin_token') || ''}`,
}))

function onImageUploaded({ event }: any) {
  const data = event?.target?.response
  if (data?.url) {
    form.image = data.url
    message.success(tr('Image uploaded'))
  }
}

const techOptions = [
  { label: 'Vue', value: 'Vue' },
  { label: 'React', value: 'React' },
  { label: 'TypeScript', value: 'TypeScript' },
  { label: 'JavaScript', value: 'JavaScript' },
  { label: 'Node.js', value: 'Node.js' },
  { label: 'Express', value: 'Express' },
  { label: 'Python', value: 'Python' },
  { label: 'Go', value: 'Go' },
  { label: 'Rust', value: 'Rust' },
  { label: 'Docker', value: 'Docker' },
  { label: 'Kubernetes', value: 'Kubernetes' },
  { label: 'Vite', value: 'Vite' },
  { label: 'Webpack', value: 'Webpack' },
  { label: 'Tailwind CSS', value: 'Tailwind CSS' },
  { label: 'Next.js', value: 'Next.js' },
  { label: 'Nuxt', value: 'Nuxt' },
  { label: 'Prisma', value: 'Prisma' },
  { label: 'PostgreSQL', value: 'PostgreSQL' },
  { label: 'MySQL', value: 'MySQL' },
  { label: 'MongoDB', value: 'MongoDB' },
  { label: 'Redis', value: 'Redis' },
  { label: 'GraphQL', value: 'GraphQL' },
  { label: 'Nginx', value: 'Nginx' },
  { label: 'Linux', value: 'Linux' },
]

const changing = ref('')
async function togglePin(row: Project) {
  if (changing.value) return
  changing.value = row.id
  try {
    await api.put('/projects/' + encodeURIComponent(row.id), { pinned: !row.pinned })
    message.success(tr(row.pinned ? 'Unpinned' : 'Pinned'))
    await syncProjects()
  } catch { /* API interceptor displays errors */ }
  finally { changing.value = '' }
}

async function syncProjects() {
  try { localStorage.setItem('sudo-projects-updated', String(Date.now())) } catch { /* Refresh on focus */ }
  await fetchProjects()
}

const columns = [
  { get title() { return tr('Name') }, key: 'name', width: 150,
    render: (row: Project) => h('div', [
      row.pinned ? h(NTag, {type:'warning',size:'small'}, { default:()=> '★ '+tr('Pinned') }) : null,
      h('div',row.name),
    ]),
  },
  { get title() { return tr('Description') }, key: 'description', ellipsis: { tooltip: true } },
  {
    get title() { return tr('Stack') }, key: 'tech', width: 200,
    render(row: Project) {
      return row.tech?.map((t: string) => h(NTag, { size: 'small', style: { marginRight: '4px' } }, { default: () => t }))
    },
  },
  { title: 'GitHub', key: 'githubRepo', width: 140 },
  {
    get title() { return tr('Actions') }, key: 'actions', width: 215, fixed: 'right' as const,
    render(row: Project) {
      return h('div', { style: { display: 'flex', gap: '8px' } }, [
        h(NButton, { size:'tiny', type:row.pinned?'warning':'default', loading:changing.value===row.id, onClick:()=>togglePin(row) },
          { default:()=>tr(row.pinned?'Unpin':'Pin') }),
        h(NButton, { size: 'tiny', onClick: () => openEdit(row) }, { default: () => tr('Edit') }),
        h(NPopconfirm, { onPositiveClick: () => remove(row.id) }, {
          trigger: () => h(NButton, { size: 'tiny', type: 'error' }, { default: () => tr('Delete') }),
          default: () => tr('Delete this item?'),
        }),
      ])
    },
  },
]

async function fetchProjects() {
  try {
    const { data } = await api.get('/projects')
    projects.value = data
  } catch { }
}

function openCreate() {
  editingId.value = ''
  form.pinned = false
  form.name = ''; form.description = ''; form.tech = []; form.link = ''; form.image = ''; form.githubRepo = ''
  showModal.value = true
}

function openEdit(p: Project) {
  editingId.value = p.id
  form.pinned = p.pinned === true
  form.name = p.name; form.description = p.description; form.tech = [...(p.tech || [])]; form.link = p.link; form.image = p.image || ''; form.githubRepo = p.githubRepo || ''
  showModal.value = true
}

async function save() {
  if (!form.name.trim() || !form.description.trim() || !form.link.trim()) {
    message.warning(tr('Enter a name, a description and a URL'))
    return
  }
  saving.value = true
  try {
    const payload = {
      pinned: form.pinned,
      name: form.name.trim(),
      description: form.description.trim(),
      tech: form.tech,
      link: form.link.trim(),
      image: form.image.trim(),
      githubRepo: form.githubRepo.trim(),
    }
    if (editingId.value) {
      await api.put(`/projects/${editingId.value}`, payload)
      message.success(tr('Updated'))
    } else {
      await api.post('/projects', payload)
      message.success(tr('Created'))
    }
    showModal.value = false
    await syncProjects()
  } catch { }
  finally { saving.value = false }
}

async function remove(id: string) {
  try {
    await api.delete(`/projects/${id}`)
    message.success(tr('Deleted'))
    await syncProjects()
  } catch { }
}

onMounted(() => fetchProjects())
</script>

<style scoped>
.visibility-note { color:#aeb9d6; font-size:14px; margin-right:12px; }
.preview { display:inline-block; color:#71f3d9; margin-bottom:14px; font-size:14px; }
.pg-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 18px; }
.pg-head h2 { margin: 0; font-size: 18px; font-weight: 600; color: #eaeffe; }
.table { background: #111931; border-radius: 12px; }
.img-preview { width: 36px; height: 36px; border-radius: 4px; object-fit: cover; border: 1px solid #364367; flex-shrink: 0; }
</style>
