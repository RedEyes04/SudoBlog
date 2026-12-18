<template>
  <n-config-provider :locale="chinese ? zhCN : enUS" :date-locale="chinese ? dateZhCN : dateEnUS" :theme="darkTheme" :theme-overrides="theme">
    <n-message-provider>
      <n-layout class="layout" has-sider>
        <n-layout-sider bordered width="var(--sidebar-width)" class="sider">
          <div class="brand">SudoBlog<span class="brand-sub"> {{ tr('Admin') }}</span></div>
          <nav class="nav">
            <n-badge v-for="m in menu" :key="m.k" :value="countFor(m.k)" :max="99" :show="countFor(m.k) > 0" processing>
              <router-link :to="m.to" class="nav-item" exact-active-class="nav-active" :title="m.label" :aria-label="m.label">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" width="17" height="17" v-html="m.icon"></svg>
                <span>{{ m.label }}</span>
              </router-link>
            </n-badge>
          </nav>
          <div class="sider-foot">
            <button class="logout-btn" :aria-label="tr('Sign out')" :title="tr('Sign out')" @click="logout">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" width="15" height="15"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
              <span>{{ tr('Sign out') }}</span>
            </button>
          </div>
        </n-layout-sider>
        <n-layout>
          <n-layout-header bordered class="header">
            <span class="header-title">{{ pageTitle }}</span>
            <n-space align="center" :size="12">
              <n-tooltip>
                <template #trigger>
                  <n-switch
                    :value="convertUploadsToWebp"
                    :rubber-band="false"
                    :aria-label="tr('Convert uploads to WebP')"
                    @update:value="setConvertUploadsToWebp"
                  >
                    <template #checked>WebP</template>
                    <template #unchecked>WebP</template>
                  </n-switch>
                </template>
                {{ tr('Convert JPG and static PNG to WebP before upload') }}
              </n-tooltip>
              <LanguageSwitch />
            </n-space>
          </n-layout-header>
          <n-layout-content class="content">
            <router-view :key="route.fullPath" />
          </n-layout-content>
        </n-layout>
      </n-layout>
    </n-message-provider>
  </n-config-provider>
</template>

<script setup lang="ts">
import { tr, chinese } from '../i18n'
import { convertUploadsToWebp, setConvertUploadsToWebp } from '../imageUpload'
import { zhCN, dateZhCN, enUS, dateEnUS } from 'naive-ui'
import LanguageSwitch from '../components/LanguageSwitch.vue'
import api from '../api'
import { computed, onMounted, onUnmounted, provide, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { useFriendsStore } from '../stores/friends'

const route = useRoute()
const auth = useAuthStore()
const friendsStore = useFriendsStore()

const pendingCount = computed(() =>
  friendsStore.applications.filter(a => a.status === 'pending').length
)

const pendingComments = ref(0)
provide('pendingComments', pendingComments)
function countFor(key:string) {
  return key === 'comments' ? pendingComments.value : key === 'applications' ? pendingCount.value : 0
}

let poll:number
function checkComments() {
  if (document.hidden) return
  api.get('/comments/admin/count').then(({data}) => {
    pendingComments.value = data.count + (data.unread || 0)
  }).catch(() => {})
}
onMounted(() => {
  if (route.path !== '/comments') checkComments()
  poll = window.setInterval(checkComments,60000)
  window.addEventListener('focus',checkComments)
  friendsStore.fetchApplications()
})
onUnmounted(() => {
  clearInterval(poll)
  window.removeEventListener('focus',checkComments)
})

const pageTitle = computed(() => {
  const p = route.path
  if (p.startsWith('/editor')) return route.params.id ? tr('Edit post') : tr('New post')
  if (p.startsWith('/posts')) return tr('Posts')
  if (p.startsWith('/diary')) return tr('Diary')
  if (p.startsWith('/friends')) return tr('Friends')
  if (p.startsWith('/comments')) return tr('Comments')
  if (p.startsWith('/notifications')) return tr('Notifications')
  if (p.startsWith('/applications')) return tr('Link requests')
  if (p.startsWith('/images')) return tr('Images')
  if (p.startsWith('/settings')) return tr('Settings')
  if (p.startsWith('/theme')) return tr('Appearance')
  if (p.startsWith('/gear')) return tr('Gear')
  if (p.startsWith('/projects')) return tr('Projects')
  if (p.startsWith('/github')) return 'GitHub'
  return tr('Dashboard')
})

const menu = [
  { k:'dashboard',    to:'/',             get label() { return tr('Dashboard') },   icon:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>' },
  { k:'posts',        to:'/posts',        get label() { return tr('Posts') }, icon:'<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>' },
  { k:'diary', to:'/diary', get label() { return tr('Diary') }, icon:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 3v18M11 8h6M11 12h4"/>' },
  { k:'editor',       to:'/editor',       get label() { return tr('New post') }, icon:'<path d="M12 20h9M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>' },
  { k:'images',       to:'/images',       get label() { return tr('Images') }, icon:'<rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>' },
  { k:'friends',      to:'/friends',      get label() { return tr('Friends') }, icon:'<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>' },
  { k:'comments', to:'/comments', get label() { return tr('Comments') }, icon:'<path d="M4 4h16v13H9l-5 4zM8 9h8M8 13h5"/>' },
  { k:'notifications', to:'/notifications', get label() { return tr('Notifications') }, icon:'<path d="M3 9h5l11-5v16L8 15H3zM8 9v6m-3 0 2 6h3l-2-6m14-5v4"/>' },
  { k:'applications', to:'/applications', get label() { return tr('Link requests') }, icon:'<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0"/>' },
  { k:'gear', to:'/gear', get label() { return tr('Gear') }, icon:'<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M12 17v4M7 21h10"/>' },
  { k:'projects',     to:'/projects',     get label() { return tr('Projects') }, icon:'<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16zM3.27 6.96L12 12.01l8.73-5.05M12 22.18V12"/>' },
  { k:'github',       to:'/github',       label:'GitHub', icon:'<path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"/>' },
  { k:'settings',     to:'/settings',     get label() { return tr('Settings') }, icon:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>' },
  { k:'theme',        to:'/theme',        get label() { return tr('Appearance') }, icon:'<path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>' },
]

import { darkTheme, theme } from '../theme'

function logout() { auth.logout() }
</script>



<style scoped>
.layout { height: 100vh; height: 100dvh; font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif; }
.sider { --sidebar-width: 200px; background: #0b1021 !important; display: flex; flex-direction: column; }
.brand { padding: 22px 18px 10px; color: #fff; font-size: 16px; font-weight: 700; letter-spacing: -0.3px; }
.brand-sub { color: #71f3d9; font-weight: 400; font-size: 13px; }

.nav { flex: 1; padding: 8px 10px; display: flex; flex-direction: column; gap: 1px; overflow-y: auto; }
.nav :deep(.n-badge) { display: flex; }
.nav-item { display: flex; align-items: center; gap: 10px; padding: 9px 12px; border-radius: 8px; color: #afbad7; text-decoration: none; font-size: 13.5px; font-weight: 500; transition: all 0.15s; flex: 1; }
.nav-item:hover { background: rgba(255,255,255,0.04); color: #ccc; }
.nav-active { background: #71f3d914; color: #71f3d9; font-weight: 600; }

.sider-foot { padding: 12px 10px; border-top: 1px solid rgba(255,255,255,0.06); }

.logout-btn { display: flex; align-items: center; justify-content: center; gap: 7px; width: 100%; padding: 9px 0; border: 1px solid rgba(255,255,255,0.1); border-radius: 8px; background: rgba(255,255,255,0.03); color: #ccc; font-size: 13px; font-family: inherit; cursor: pointer; transition: all 0.15s; }
.logout-btn:hover { background: rgba(239,68,68,0.15); border-color: rgba(239,68,68,0.3); color: #f87171; }

.header { height: 48px; justify-content:space-between; min-height: 48px; display: flex; align-items: center; padding: 0 24px; background: #0e152a; backdrop-filter: blur(12px); }
.header-title { font-size: 14px; font-weight: 600; color: #e9efff; }
.content { padding: 24px; background: #090e1f; }
@media (max-width: 760px) {
  .sider { --sidebar-width: 52px; }
  .brand, .nav-item span, .logout-btn span { display: none; }
  .nav, .sider-foot { padding: 6px 4px; }
  .nav-item, .logout-btn { justify-content: center; min-height: 43px; padding: 0; }
  .content, .header { padding: 12px; }
}
</style>
