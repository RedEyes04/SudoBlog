<template>
  <n-config-provider :theme-overrides="theme">
  <div class="login">
    <div class="login-card">
      <h1>SudoBlog</h1>
      <p class="sub">Admin sign-in</p>
      <n-form :model="f" :rules="rules" label-placement="top">
        <n-form-item path="username" label="Username">
          <n-input v-model:value="f.username" placeholder="Username" size="large" />
        </n-form-item>
        <n-form-item path="password" label="Password">
          <n-input v-model:value="f.password" type="password" placeholder="Password" size="large" @keyup.enter="login" />
        </n-form-item>
        <n-button type="primary" :loading="loading" block size="large" @click="login">Sign in</n-button>
      </n-form>
      <p class="foot">SudoBlog Admin</p>
    </div>
  </div>
  </n-config-provider>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { createDiscreteApi } from 'naive-ui'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const auth = useAuthStore()
const { message } = createDiscreteApi(['message'])
const loading = ref(false)
const theme = { common: { primaryColor: '#5342ab', primaryColorHover: '#6656c2', primaryColorPressed: '#3a2f89' } }
const f = reactive({ username: '', password: '' })

const rules = {
  username: [{ required: true, message: 'Enter a username', trigger: 'blur' }],
  password: [{ required: true, message: 'Enter a password', trigger: 'blur' }],
}

async function login() {
  loading.value = true
  try { await auth.login(f.username, f.password); message.success('Signed in'); router.push('/') }
  catch { } finally { loading.value = false }
}
</script>

<style scoped>
.login { display: flex; align-items: center; justify-content: center; min-height: 100dvh; background: radial-gradient(ellipse at 80% 95%, #403470, #141b39 44%, #080b19 90%); }
.login-card { width: min(360px, 92vw); padding: 48px 36px 32px; border-radius: 16px; background: #fff; border: 1px solid rgba(0,0,0,0.06); box-shadow: 0 20px 80px #0004; }
h1 { text-align: center; margin: 0; font-size: 24px; font-weight: 700; color: #1a1a1a; letter-spacing: -0.5px; }
.sub { text-align: center; margin: 4px 0 36px; color: #56576b; font-size: 13px; }
.foot { text-align: center; margin: 32px 0 0; color: #677698; font-size: 11px; }
</style>
