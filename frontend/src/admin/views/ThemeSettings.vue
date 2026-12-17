<template>
  <div>
    <div class="pg-head"><h2>{{ tr('Appearance') }}</h2><n-button type="primary" :loading="saving" :disabled="store.loading || generating" @click="saveAll">{{ tr('Save settings') }}</n-button></div>

    <n-space vertical :size="16">
      <!-- Personal Info -->
      <n-card :title="tr('Profile')" class="card">
        <n-form label-placement="top" size="small">
          <n-grid :cols="2" :x-gap="16">
            <n-gi><n-form-item :label="tr('Display name')"><n-input v-model:value="form.site.name" /></n-form-item></n-gi>
            <n-gi><n-form-item :label="tr('Avatar')"><n-input v-model:value="form.site.avatar" /></n-form-item></n-gi>
          </n-grid>
          <n-form-item :label="tr('Site thumbnail URL')">
            <n-input v-model:value="form.site.thumbnail" placeholder="/site-thumbnail.jpg" clearable @clear="form.site.thumbnail = ''" />
          </n-form-item>
          <n-form-item :label="tr('Bio')"><n-input v-model:value="form.site.bio" type="textarea" :rows="3" /></n-form-item>
          <n-form-item :label="tr('English bio (optional)')">
            <n-input v-model:value="form.site.bioEn" type="textarea" :rows="3"
              :placeholder="tr('Shown first on the About page. Leave blank to use your original bio.')" />
          </n-form-item>
          <n-grid :cols="2" :x-gap="16">
            <n-gi><n-form-item :label="tr('ICP filing number')"><n-input v-model:value="form.site.beian" /></n-form-item></n-gi>
            <n-gi><n-form-item :label="tr('GitHub username')"><n-input v-model:value="form.site.githubUsername" :placeholder="tr('GitHub username')" /></n-form-item></n-gi>
          </n-grid>
        </n-form>
      </n-card>

      <!-- ASCII Banner -->
      <n-card :title="tr('ASCII banner')" class="card">
        <template #header-extra>
          <span class="card-hint">{{ tr('Shown on the terminal home screen') }}</span>
        </template>
        <n-space :size="8" align="center">
          <n-input :disabled="generating || saving" @update:value="generated = ''" v-model:value="asciiText" :placeholder="tr('Enter banner text')" style="flex:1" @keyup.enter="genAscii" />
          <n-button type="primary" :loading="generating" @click="genAscii">{{ tr('Generate') }}</n-button>
        </n-space>
        <div v-if="generated" class="ascii-preview"><pre>{{ generated }}</pre><n-button size="tiny" type="primary" style="margin-top:8px" @click="applyAscii" :loading="saving" :disabled="generating || store.loading">{{ tr('Apply to homepage') }}</n-button></div>
        <p class="card-hint">{{ tr('For manual edits below, click Save settings.') }}</p>
        <n-input :disabled="saving || store.loading" v-model:value="form.asciiBanner" @update:value="generated = ''" type="textarea" :rows="6" :placeholder="tr('Edit the ASCII banner…')" class="ascii-input" />
        <div v-if="form.asciiBanner" class="ascii-render"><pre>{{ form.asciiBanner }}</pre></div>
      </n-card>
    </n-space>
  </div>
</template>

<script setup lang="ts">
import { tr } from '../i18n'
import { reactive, ref, onMounted } from 'vue'
import { useMessage } from 'naive-ui'
import api from '../api'
import { useConfigStore } from '../stores/config'

const store = useConfigStore()
const message = useMessage()
const saving = ref(false)

const form = reactive({
  site: { name: '', avatar: '', thumbnail: '', bio: '', bioEn: '', beian: '', githubUsername: '' },
  asciiBanner: '',
})

const asciiText = ref('')
const generated = ref('')
const generating = ref(false)

async function genAscii() {
  if (!asciiText.value.trim()) { message.warning(tr('Enter some text')); return }
  if (generating.value || saving.value) return
  generated.value = ''
  generating.value = true
  try { const { data } = await api.post('/config/ascii', { text: asciiText.value.trim() }); if (data.ascii?.trim()) generated.value = data.ascii
    else message.warning(tr('This font cannot render that text. Try Latin letters or numbers.')) } catch { }
  finally { generating.value = false }
}
async function applyAscii() {
  if (saving.value || !generated.value.trim()) return
  saving.value = true
  try {
    const saved = await store.updateConfig({ asciiBanner: generated.value })
    form.asciiBanner = saved.asciiBanner
    generated.value = ''
    message.success(tr('Banner saved to homepage'))
  } catch {
    // The API interceptor reports failures. Keep the preview for retry.
  } finally {
    saving.value = false
  }
}

async function saveAll() {
  if (generating.value || saving.value) return
  saving.value = true
  try {
    const saved = await store.updateConfig({
      site: { ...form.site, thumbnail: form.site.thumbnail?.trim() || '' },
      asciiBanner: generated.value || form.asciiBanner,
    })
    form.asciiBanner = saved.asciiBanner
    generated.value = ''
    message.success(tr('Saved'))
  } catch { }
  finally { saving.value = false }
}

onMounted(async () => {
  await store.fetchConfig()
  form.site.name = store.config.site.name
  form.site.avatar = store.config.site.avatar
  form.site.thumbnail = store.config.site.thumbnail || ''
  form.site.bio = store.config.site.bio
  form.site.bioEn = store.config.site.bioEn || ''
  form.site.beian = store.config.site.beian
  form.site.githubUsername = store.config.site.githubUsername || ''
  form.asciiBanner = store.config.asciiBanner
})
</script>

<style scoped>
.pg-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 18px; }
.pg-head h2 { margin: 0; font-size: 18px; font-weight: 600; color: #eaeffe; }
.card { border-radius: 12px; }
.card-hint { font-size: 12px; color: #a6b6d6; font-weight: 400; }
.ascii-preview, .ascii-render { margin-top: 12px; background: #060919; border-radius: 8px; padding: 14px 18px; }
.ascii-preview pre, .ascii-render pre { color: #a0d995; font-family: 'Hack NF', monospace; font-size: 11px; line-height: 1.2; margin: 0; white-space: pre; overflow-x: auto; max-height: 180px; font-smooth: never; -webkit-font-smoothing: none; }
.ascii-input { margin-top: 12px; }
.ascii-input :deep(textarea) { font-family: 'Fira Code', monospace; font-size: 13px; }
</style>
