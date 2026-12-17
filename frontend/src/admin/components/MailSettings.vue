<script setup lang="ts">
import { computed, reactive, ref, onMounted } from 'vue'
import { useMessage } from 'naive-ui'
import { tr } from '../i18n'
import { useConfigStore } from '../stores/config'
import api from '../api'

defineProps<{ ownerEmail:string }>()
const store = useConfigStore()
const message = useMessage()
const ready = ref(false)
const saving = ref(false)
const testing = ref(false)
const events = [
  ['notifyComments','New comments and replies → owner'],
  ['notifyReplies','Owner replies → visitor'],
  ['notifyFriends','Link requests → owner'],
] as const
const qqDefaults = { host:'smtp.qq.com', port:465, secure:true }
const smtp = reactive({
  ...qqDefaults, user:'', pass:'', from:'', to:'',
  notifyComments:true, notifyReplies:true, notifyFriends:true,
})

const isQQ = computed(() => smtp.host.trim().toLowerCase() === qqDefaults.host)
const switchingToQQ = computed(() => {
  const savedHost = store.config.smtp?.host?.trim().toLowerCase()
  return isQQ.value && !!savedHost && savedHost !== qqDefaults.host
})

function useQQ() {
  if (!isQQ.value) smtp.pass = ''
  Object.assign(smtp, qqDefaults)
}

async function load() {
  try {
    await store.fetchConfig()
    const saved = store.config.smtp
    Object.assign(smtp, saved)
    if (!saved?.host?.trim()) useQQ()
    ready.value = true
  } catch { /* Interceptor reports load errors. */ }
}
onMounted(load)

async function save(test = false) {
  if (!ready.value || saving.value) return
  if (switchingToQQ.value && !smtp.pass.trim()) {
    return message.warning(tr('Enter a new QQ authorization code when switching servers.'))
  }
  if (test && (!smtp.host.trim() || !(smtp.from.trim() || smtp.user.trim()))) {
    return message.warning(tr('Enter an SMTP server and sender first.'))
  }
  saving.value = true
  testing.value = test
  try {
    await store.updateConfig({smtp:{...smtp}})
    smtp.pass = ''
    message.success(tr('Saved'))
    if (test) {
      await api.post('/comments/admin/test-mail',{}, {timeout:40000})
      message.success(tr('Test email sent'))
    }
  } catch { /* Interceptor reports save or delivery errors. */ }
  finally { saving.value = testing.value = false }
}
</script>

<template>
  <n-card :title="tr('Email notifications')" class="mail">
    <template #header-extra>
      <n-button v-if="ready && (!isQQ || smtp.port !== qqDefaults.port || !smtp.secure)"
        size="small" :disabled="saving" @click="useQQ">{{ tr('Use QQ defaults') }}</n-button>
    </template>
    <n-button v-if="!ready" :loading="store.loading" @click="load">{{ tr('Reload') }}</n-button>
    <n-form v-else label-placement="top" size="small" @submit.prevent="save()">
      <div class="events">
        <label v-for="[key,label] in events" :key="key">
          <n-switch v-model:value="smtp[key]" size="small" :aria-label="tr(label)" /> {{ tr(label) }}
        </label>
      </div>
      <div class="fields">
        <n-form-item :label="tr('SMTP server')"><n-input v-model:value="smtp.host" :placeholder="qqDefaults.host" /></n-form-item>
        <n-form-item :label="tr('Port')"><n-input-number v-model:value="smtp.port" :min="1" :max="65535" :clearable="false" style="width:100%" /></n-form-item>
        <n-form-item label="SSL / TLS"><n-switch v-model:value="smtp.secure" /></n-form-item>
        <n-form-item :label="tr(isQQ ? 'QQ email address' : 'Username')"><n-input v-model:value="smtp.user" :placeholder="isQQ ? '123456789@qq.com' : undefined" /></n-form-item>
        <n-form-item :label="tr(isQQ ? 'QQ SMTP authorization code' : 'Password')">
          <n-input v-model:value="smtp.pass" type="password" autocomplete="new-password"
            :placeholder="tr(isQQ && (switchingToQQ || !store.config.smtp?.user) ? 'Enter the QQ authorization code' : 'Leave blank to keep password')" />
        </n-form-item>
        <n-form-item :label="tr('From address')"><n-input v-model:value="smtp.from" :placeholder="smtp.user || (isQQ ? '123456789@qq.com' : 'blog@example.com')" /></n-form-item>
        <n-form-item :label="tr('Owner inbox (optional)')"><n-input v-model:value="smtp.to" :input-props="{type:'email'}" :placeholder="ownerEmail" /></n-form-item>
      </div>
      <p>{{ tr('Leave the inbox blank to use your owner email. Reply notices go only to the visitor you reply to.') }}</p>
      <n-space>
        <n-button attr-type="submit" type="primary" :loading="saving && !testing" :disabled="saving">{{ tr('Save') }}</n-button>
        <n-button attr-type="button" :loading="testing" :disabled="saving" @click="save(true)">{{ tr('Save and send test email') }}</n-button>
      </n-space>
    </n-form>
  </n-card>
</template>

<style scoped>
.mail { margin-bottom:20px; border-radius:12px; }
.events,.fields { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(220px,100%),1fr)); gap:0 16px; }
.events { margin-bottom:20px; gap:10px; }
.events label { display:flex; gap:10px; align-items:center; padding:12px; border-radius:8px; background:#ffffff08; }
p { margin:0 0 16px; color:#a6b4d2; font-size:13px; }
</style>
