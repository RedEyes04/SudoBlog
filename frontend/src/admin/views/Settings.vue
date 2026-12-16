<template>
  <div>
    <div class="pg-head"><h2>{{ tr('Settings') }}</h2><n-button type="primary" :loading="saving" @click="saveAll">{{ tr('Save settings') }}</n-button></div>

    <n-space vertical :size="16">
      <n-card :title="tr('Site')" class="card">
        <n-form label-placement="top" size="small">
          <n-grid :cols="3" :x-gap="16">
            <n-gi><n-form-item :label="tr('Site title')"><n-input v-model:value="form.site.title" /></n-form-item></n-gi>
            <n-gi><n-form-item :label="tr('Terminal user')"><n-input v-model:value="form.site.username" /></n-form-item></n-gi>
            <n-gi><n-form-item :label="tr('Hostname')"><n-input v-model:value="form.site.hostname" /></n-form-item></n-gi>
          </n-grid>
        </n-form>
      </n-card>

      <!-- SMTP / Email Notification -->
      <n-card :title="tr('Email notifications')" class="card">
        <template #header-extra>
          <n-button size="small" :loading="testingMail" @click="testMail">{{ tr('Send test email') }}</n-button>
        </template>
        <n-grid :cols="3" :x-gap="16">
          <n-gi>
            <n-form label-placement="top" size="small">
              <n-form-item :label="tr('SMTP server')"><n-input v-model:value="form.smtp.host" placeholder="smtp.example.com" /></n-form-item>
              <n-form-item :label="tr('Port')"><n-input-number v-model:value="form.smtp.port" :min="1" :max="65535" style="width:100%" /></n-form-item>
              <n-form-item label="SSL"><n-switch v-model:value="form.smtp.secure" /></n-form-item>
            </n-form>
          </n-gi>
          <n-gi>
            <n-form label-placement="top" size="small">
              <n-form-item :label="tr('Username')"><n-input v-model:value="form.smtp.user" /></n-form-item>
              <n-form-item :label="tr('Password')"><n-input v-model:value="form.smtp.pass" type="password" :placeholder="tr('Leave blank to keep password')" autocomplete="new-password" /></n-form-item>
            </n-form>
          </n-gi>
          <n-gi>
            <n-form label-placement="top" size="small">
              <n-form-item :label="tr('From address')"><n-input v-model:value="form.smtp.from" placeholder="blog@example.com" /></n-form-item>
              <n-form-item :label="tr('To address')"><n-input v-model:value="form.smtp.to" placeholder="admin@example.com" /></n-form-item>
            </n-form>
          </n-gi>
        </n-grid>
      </n-card>

      <!-- Security -->
      <n-card :title="tr('Security')" class="card">
        <n-grid :cols="2" :x-gap="24">
          <n-gi>
            <h4 class="sec-title">{{ tr('Admin credentials') }}</h4>
            <n-form label-placement="top" size="small">
              <n-form-item :label="tr('New username')"><n-input v-model:value="cred.username" :placeholder="tr('Leave blank to keep current name')" /></n-form-item>
              <n-form-item :label="tr('New password')"><n-input v-model:value="cred.password" type="password" :placeholder="tr('At least 4 characters')" /></n-form-item>
              <n-form-item :label="tr('Confirm password')"><n-input v-model:value="cred.confirm" type="password" :placeholder="tr('Re-enter password')" /></n-form-item>
              <n-button type="warning" :loading="changing" @click="changeCreds">{{ tr('Update credentials') }}</n-button>
            </n-form>
          </n-gi>
          <n-gi>
            <h4 class="sec-title">{{ tr('Admin access') }}</h4>
            <n-form label-placement="top" size="small">
              <n-form-item :label="tr('URL path')"><n-input v-model:value="form.admin.path" placeholder="/admin" /></n-form-item>
              <n-form-item :label="tr('Terminal command')"><n-input v-model:value="form.admin.command" placeholder="admin" /></n-form-item>
            </n-form>
          </n-gi>
        </n-grid>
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
  site: { title: '', username: '', hostname: '' },
  smtp: { host: '', port: 465, secure: true, user: '', pass: '', from: '', to: '' },
  admin: { path: '/admin', command: 'admin' },
})

const testingMail = ref(false)

async function testMail() {
  testingMail.value = true
  try {
    const { data } = await api.post('/friends/test-mail')
    message.success(data.message || tr('Test email sent'))
  } catch { } finally { testingMail.value = false }
}

// Credentials
const cred = reactive({ username: '', password: '', confirm: '' })
const changing = ref(false)

async function changeCreds() {
  if (!cred.password) { message.warning(tr('Enter a new password')); return }
  if (cred.password.length < 4) { message.warning(tr('Use at least 4 characters')); return }
  if (cred.password !== cred.confirm) { message.warning(tr('Passwords do not match')); return }
  changing.value = true
  try {
    const p: any = { newPassword: cred.password }
    if (cred.username.trim()) p.newUsername = cred.username.trim()
    await api.put('/auth/credentials', p)
    message.success(tr('Credentials updated'))
    cred.username = ''; cred.password = ''; cred.confirm = ''
  } catch { } finally { changing.value = false }
}

async function saveAll() {
  saving.value = true
  try {
    await store.updateConfig({
      site: { ...store.config.site, title: form.site.title, username: form.site.username, hostname: form.site.hostname },
      smtp: form.smtp,
      admin: form.admin,
    })
    form.smtp.pass = ''
    message.success(tr('Saved'))
  } catch { }
  finally { saving.value = false }
}

onMounted(async () => {
  await store.fetchConfig()
  form.site.title = store.config.site.title
  form.site.username = store.config.site.username
  form.site.hostname = store.config.site.hostname
  if (store.config.smtp) form.smtp = { ...store.config.smtp }
  if (store.config.admin) { form.admin.path = store.config.admin.path || '/admin'; form.admin.command = store.config.admin.command || 'admin' }
})
</script>

<style scoped>
.pg-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 18px; }
.pg-head h2 { margin: 0; font-size: 18px; font-weight: 600; color: #eaeffe; }
.card { border-radius: 12px; }
.sec-title { margin: 0 0 14px; font-size: 14px; font-weight: 600; color: #c0cae6; }
</style>
