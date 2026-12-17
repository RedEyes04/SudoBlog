<template>
  <n-config-provider :locale="chinese ? zhCN : enUS" :date-locale="chinese ? dateZhCN : dateEnUS" :theme="darkTheme" :theme-overrides="theme">
    <main class="login">
      <section class="card">
        <header><b>SudoBlog<span>_</span></b><LanguageSwitch /></header>
        <p v-if="mode === 'checking'" role="status">{{ tr('Checking setup…') }}</p>
        <n-button v-else-if="mode === 'error'" block @click="check">{{ tr('Retry connection') }}</n-button>
        <form v-else @submit.prevent="submit">
          <h1>{{ tr(setup ? 'Create administrator' : 'Admin sign-in') }}</h1>
          <label>{{ tr('Username') }}
            <input v-model.trim="username" required autocomplete="username" :maxlength="setup ? 64 : undefined" />
          </label>
          <label>{{ tr('Password') }}
            <input v-model="password" required type="password" :autocomplete="setup ? 'new-password' : 'current-password'" />
          </label>
          <template v-if="setup">
            <label>{{ tr('Confirm password') }}
              <input v-model="confirm" type="password" required autocomplete="new-password" />
            </label>
          </template>
          <p v-if="error" role="alert">{{ tr(error) }}</p>
          <n-button type="primary" attr-type="submit" :loading="busy" block size="large">
            {{ tr(setup ? 'Create and sign in' : 'Sign in') }}
          </n-button>
        </form>
      </section>
    </main>
  </n-config-provider>
</template>

<script setup lang="ts">
import { computed, ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { zhCN, dateZhCN, enUS, dateEnUS } from 'naive-ui'
import { isAxiosError } from 'axios'
import { tr, chinese } from '../i18n'
import LanguageSwitch from '../components/LanguageSwitch.vue'
import { useAuthStore } from '../stores/auth'
import { darkTheme, theme } from '../theme'
import api from '../api'

const router = useRouter()
const auth = useAuthStore()
const mode = ref<'checking' | 'setup' | 'login' | 'error'>('checking')
const setup = computed(() => mode.value === 'setup')
const busy = ref(false)
const username = ref('')
const password = ref('')
const confirm = ref('')
const error = ref('')

async function check() {
  mode.value = 'checking'
  try {
    const { data } = await api.get('/auth/setup')
    mode.value = data.required ? 'setup' : 'login'
  } catch { mode.value = 'error' }
}
onMounted(check)

async function submit() {
  if (busy.value) return
  error.value = ''
  if (!username.value) return error.value = 'Enter a username'
  if (setup.value) {
    if (password.value !== confirm.value) return error.value = 'Passwords do not match'
  }
  busy.value = true
  try {
    await auth.login(username.value, password.value, setup.value)
    await router.replace('/')
  } catch (err) {
    if (isAxiosError(err) && err.response?.status === 409) {
      password.value = confirm.value = ''
      await check()
    }
  } finally { busy.value = false }
}
</script>

<style scoped>
.login { min-height:100dvh; display:grid; place-items:center; background:radial-gradient(ellipse at 80% 95%,#403470,#141b39 44%,#080b19 90%); padding:24px 0; color:#edf2ff }
.card { box-sizing:border-box; width:min(420px,92vw); padding:clamp(20px,5vw,34px); border-radius:16px; background:#111931; border:1px solid #303c60; box-shadow:0 20px 80px #0004 }
header { display:flex; align-items:center; margin-bottom:24px; font:17px monospace }
span { color:#71f3d9 }
h1 { font-size:23px; margin:0 0 12px }
p { color:#b7c2e1; line-height:1.6 }
label { display:block; margin:16px 0 6px }
input { box-sizing:border-box; display:block; width:100%; margin-top:6px; font:16px monospace; padding:11px; background:#090f21; border:1px solid #3c4869; border-radius:7px; color:inherit }
input:focus { outline:2px solid #71f3d9 }
[role=alert] { color:#ff9dae }
form :deep(.n-button) { margin-top:20px }
</style>
