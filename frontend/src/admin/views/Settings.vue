<template>
  <div>
    <div class="pg-head"><h2>{{ tr('Settings') }}</h2><n-button type="primary" :loading="saving" :disabled="!ready" @click="saveAll">{{ tr('Save settings') }}</n-button></div>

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

      <n-card :title="tr('Navigation bar')" class="card">
        <template #header-extra>
          <n-button size="small" secondary @click="resetNav">{{ tr('Restore navigation') }}</n-button>
        </template>
        <n-form label-placement="top" size="small" class="nav-options">
          <n-form-item :label="tr('Display mode')">
            <n-select v-model:value="form.site.navMode" :options="[
              { value: 'auto', label: tr('Auto-hide') },
              { value: 'fixed', label: tr('Always visible') },
              { value: 'hidden', label: tr('Hidden') },
            ]" />
          </n-form-item>
          <n-form-item :label="tr('Brand text')">
            <n-input v-model:value="form.site.navBrand" :maxlength="48" :placeholder="form.site.title" />
          </n-form-item>
          <n-form-item :label="tr('Show pointing hand')">
            <n-switch v-model:value="form.site.navHint" :disabled="form.site.navMode !== 'auto'" />
          </n-form-item>
        </n-form>
        <div v-for="(item, i) in form.site.navItems" :key="item.mode" class="link-row">
          <n-switch size="small" v-model:value="item.visible" :aria-label="destinations[item.mode].label" />
          <span>{{ tr(destinations[item.mode].label) }}</span>
          <n-input v-model:value="item.label" size="small" :maxlength="24" :placeholder="destinations[item.mode].label" />
          <n-button size="small" :aria-label="tr('Move up')" :disabled="i === 0" @click="move(i,-1)">↑</n-button>
          <n-button size="small" :aria-label="tr('Move down')" :disabled="i === form.site.navItems.length - 1" @click="move(i,1)">↓</n-button>
        </div>
      </n-card>

      <n-card :title="tr('Browser tab')" class="card">
        <n-form label-placement="top" size="small">
          <n-form-item :label="tr('Home title')">
            <n-input v-model:value="form.site.homeTitle" :maxlength="120" :placeholder="form.site.title" />
          </n-form-item>
          <n-form-item :label="tr('Page title format')">
            <n-input v-model:value="form.site.pageTitleTemplate" :maxlength="120" placeholder="{page} · {site}" />
          </n-form-item>
          <p class="format-tip">{{ tr('Use {page} for the page or article title and {site} for the site title.') }}</p>
          <n-form-item :label="tr('Tab icon')">
            <n-input v-model:value="form.site.favicon" :maxlength="2048" placeholder="/terminal.svg" />
          </n-form-item>
        </n-form>
        <div class="tabs-preview">
          <span>{{ tabTitle(form.site) }}</span>
          <span>{{ tabTitle(form.site, tr('Example article')) }}</span>
        </div>
      </n-card>

      <!-- Security -->
      <n-card :title="tr('Security')" class="card">
        <n-grid :cols="2" :x-gap="24">
          <n-gi>
            <h4 class="sec-title">{{ tr('Admin credentials') }}</h4>
            <n-form label-placement="top" size="small">
              <n-form-item :label="tr('New username')"><n-input v-model:value="cred.username" :placeholder="tr('Leave blank to keep current name')" /></n-form-item>
              <n-form-item :label="tr('New password')"><n-input v-model:value="cred.password" type="password" :placeholder="tr('Enter a new password')" /></n-form-item>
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
import { destinations, displaySettings, tabTitle } from '../../data/navigation'
import { tr } from '../i18n'
import { reactive, ref, onMounted } from 'vue'
import { useMessage } from 'naive-ui'
import api from '../api'
import { useConfigStore } from '../stores/config'

const store = useConfigStore()
const message = useMessage()
const ready = ref(false)
const saving = ref(false)

const form = reactive({
  site: { ...displaySettings(), title: '', username: '', hostname: '' },
  admin: { path: '/admin', command: 'admin' },
})

// Credentials
const cred = reactive({ username: '', password: '', confirm: '' })
const changing = ref(false)

async function changeCreds() {
  if (!cred.password) { message.warning(tr('Enter a new password')); return }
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

function move(index: number, direction: number) {
  const items = form.site.navItems
  items.splice(index + direction, 0, ...items.splice(index, 1))
}

function resetNav() {
  const { navMode, navBrand, navHint, navItems } = displaySettings()
  Object.assign(form.site, { navMode, navBrand, navHint, navItems })
}

async function saveAll() {
  if (!ready.value) return
  if (form.site.navMode !== 'hidden' && !form.site.navItems.some(item => item.visible))
    return message.warning(tr('Keep at least one link or hide the navigation bar.'))
  form.site.favicon = form.site.favicon.trim()
  if (form.site.favicon && !/^(?:https?:\/\/[^/\s\\]|\/(?!\/))[^\s\\]*$/i.test(form.site.favicon))
    return message.warning(tr('Enter a web address or a path starting with /'))
  saving.value = true
  try {
    await store.updateConfig({
      site: { ...form.site },
      admin: form.admin,
    })
    message.success(tr('Saved'))
  } catch { }
  finally { saving.value = false }
}

onMounted(async () => {
  await store.fetchConfig()
  Object.assign(form.site, displaySettings(store.config.site))
  ready.value = true
  form.site.title = store.config.site.title
  form.site.username = store.config.site.username
  form.site.hostname = store.config.site.hostname
  if (store.config.admin) { form.admin.path = store.config.admin.path || '/admin'; form.admin.command = store.config.admin.command || 'admin' }
})
</script>

<style scoped>
.pg-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 18px; }
.pg-head h2 { margin: 0; font-size: 18px; font-weight: 600; color: #eaeffe; }
.card { border-radius: 12px; }
.sec-title { margin: 0 0 14px; font-size: 14px; font-weight: 600; color: #c0cae6; }
.nav-options { display: grid; grid-template-columns: repeat(auto-fit,minmax(160px,1fr)); gap: 0 16px; }
.link-row { display: grid; grid-template-columns: auto 6em minmax(0,1fr) auto auto; align-items: center; gap: 8px; padding: 7px 0; border-top: 1px solid #ffffff10; }
.format-tip { margin: -12px 0 16px; color: #9caac9; font-size: 13px; }
.tabs-preview { display: flex; flex-wrap: wrap; gap: 5px; border-bottom: 2px solid #35425d; }
.tabs-preview span { background: #27334a; padding: 7px 15px; border-radius: 9px 9px 0 0; overflow-wrap: anywhere; }
.tabs-preview span:first-child { color: #76efdc; background: #35425d; }
@media (max-width: 520px) {
  .link-row { grid-template-columns: auto 1fr auto auto; }
  .link-row .n-input { grid-row: 2; grid-column: 2 / -1; }
}
</style>
