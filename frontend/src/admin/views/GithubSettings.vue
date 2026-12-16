<template>
  <div>
    <div class="pg-head"><h2>GitHub</h2><n-button type="primary" :loading="saving" @click="saveAll">{{ tr('Save settings') }}</n-button></div>

    <n-space vertical :size="16">
      <n-card :title="tr('Profile')" class="card">
        <n-form label-placement="top" size="small">
          <n-form-item :label="tr('GitHub username')">
            <n-input v-model:value="form.githubUsername" :placeholder="tr('e.g. RedEyes04')" />
          </n-form-item>
          <div class="form-hint">{{ tr('Enter a public GitHub username to show the contribution calendar on the Projects page.') }}</div>
        </n-form>
      </n-card>

    </n-space>
  </div>
</template>

<script setup lang="ts">
import { tr } from '../i18n'
import { reactive, ref, onMounted } from 'vue'
import { useMessage } from 'naive-ui'
import { useConfigStore } from '../stores/config'

const store = useConfigStore()
const message = useMessage()
const saving = ref(false)

const form = reactive({
  githubUsername: '',
})

async function saveAll() {
  saving.value = true
  try {
    await store.updateConfig({
      site: { ...store.config.site, githubUsername: form.githubUsername },
    })
    message.success(tr('Saved'))
  } catch { }
  finally { saving.value = false }
}

onMounted(async () => {
  await store.fetchConfig()
  form.githubUsername = store.config.site.githubUsername || ''
})
</script>

<style scoped>
.pg-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 18px; }
.pg-head h2 { margin: 0; font-size: 18px; font-weight: 600; color: #eaeffe; }
.card { border-radius: 12px; }
.form-hint { margin-top: 4px; font-size: 12px; color: #a6b6d6; }
</style>
