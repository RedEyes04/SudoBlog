<template>
  <div>
    <div class="pg-head"><h2>Appearance</h2><n-button type="primary" :loading="saving" @click="saveAll">Save settings</n-button></div>

    <n-space vertical :size="16">
      <!-- Personal Info -->
      <n-card title="Profile" class="card">
        <n-form label-placement="top" size="small">
          <n-grid :cols="2" :x-gap="16">
            <n-gi><n-form-item label="Display name"><n-input v-model:value="form.site.name" /></n-form-item></n-gi>
            <n-gi><n-form-item label="Avatar"><n-input v-model:value="form.site.avatar" /></n-form-item></n-gi>
          </n-grid>
          <n-form-item label="Bio"><n-input v-model:value="form.site.bio" type="textarea" :rows="3" /></n-form-item>
          <n-form-item label="English bio (optional)">
            <n-input v-model:value="form.site.bioEn" type="textarea" :rows="3"
              placeholder="Shown first on the About page. Leave blank to use your original bio." />
          </n-form-item>
          <n-grid :cols="2" :x-gap="16">
            <n-gi><n-form-item label="ICP filing number"><n-input v-model:value="form.site.beian" /></n-form-item></n-gi>
            <n-gi><n-form-item label="GitHub username"><n-input v-model:value="form.site.githubUsername" placeholder="GitHub username" /></n-form-item></n-gi>
          </n-grid>
          <n-grid :cols="2" :x-gap="16">
            <n-gi><n-form-item label="Twikoo environment ID or URL"><n-input v-model:value="form.site.twikooEnvId" placeholder="https://twikoo.xxx.top" /></n-form-item></n-gi>
          </n-grid>
        </n-form>
      </n-card>

      <!-- ASCII Banner -->
      <n-card title="ASCII banner" class="card">
        <template #header-extra>
          <span class="card-hint">Shown on the terminal home screen</span>
        </template>
        <n-space :size="8" align="center">
          <n-input v-model:value="asciiText" placeholder="Enter banner text" style="flex:1" @keyup.enter="genAscii" />
          <n-button type="primary" :loading="generating" @click="genAscii">Generate</n-button>
        </n-space>
        <div v-if="generated" class="ascii-preview"><pre>{{ generated }}</pre><n-button size="tiny" type="primary" style="margin-top:8px" @click="applyAscii">Apply</n-button></div>
        <n-input v-model:value="form.asciiBanner" type="textarea" :rows="6" placeholder="Edit the ASCII banner…" class="ascii-input" />
        <div v-if="form.asciiBanner" class="ascii-render"><pre>{{ form.asciiBanner }}</pre></div>
      </n-card>
    </n-space>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref, onMounted } from 'vue'
import { useMessage } from 'naive-ui'
import api from '../api'
import { useConfigStore } from '../stores/config'

const store = useConfigStore()
const message = useMessage()
const saving = ref(false)

const form = reactive({
  site: { name: '', avatar: '', bio: '', bioEn: '', beian: '', twikooEnvId: '', githubUsername: '' },
  asciiBanner: '',
})

const asciiText = ref('')
const generated = ref('')
const generating = ref(false)

async function genAscii() {
  if (!asciiText.value.trim()) { message.warning('Enter some text'); return }
  generating.value = true
  try { const { data } = await api.post('/config/ascii', { text: asciiText.value.trim() }); generated.value = data.ascii } catch { }
  finally { generating.value = false }
}
function applyAscii() { form.asciiBanner = '\n' + generated.value + '\n'; message.success('Applied') }

async function saveAll() {
  saving.value = true
  try {
    await store.updateConfig({
      site: { ...store.config.site, ...form.site },
      asciiBanner: form.asciiBanner,
    })
    message.success('Saved')
  } catch { }
  finally { saving.value = false }
}

onMounted(async () => {
  await store.fetchConfig()
  form.site.name = store.config.site.name
  form.site.avatar = store.config.site.avatar
  form.site.bio = store.config.site.bio
  form.site.bioEn = store.config.site.bioEn || ''
  form.site.beian = store.config.site.beian
  form.site.twikooEnvId = store.config.site.twikooEnvId || ''
  form.site.githubUsername = store.config.site.githubUsername || ''
  form.asciiBanner = store.config.asciiBanner
})
</script>

<style scoped>
.pg-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 18px; }
.pg-head h2 { margin: 0; font-size: 18px; font-weight: 600; color: #1a1a1a; }
.card { border-radius: 12px; }
.card-hint { font-size: 12px; color: #999; font-weight: 400; }
.ascii-preview, .ascii-render { margin-top: 12px; background: #1a1a1a; border-radius: 8px; padding: 14px 18px; }
.ascii-preview pre, .ascii-render pre { color: #a0d995; font-family: 'Hack NF', monospace; font-size: 11px; line-height: 1.2; margin: 0; white-space: pre; overflow-x: auto; max-height: 180px; font-smooth: never; -webkit-font-smoothing: none; }
.ascii-input { margin-top: 12px; }
.ascii-input :deep(textarea) { font-family: 'Fira Code', monospace; font-size: 13px; }
</style>
