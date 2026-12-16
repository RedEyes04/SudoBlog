import { createApp } from 'vue'
import './styles/global.css'
import { adminConfig, siteConfig, loadConfig } from './data/config'
import App from './App.vue'

async function bootstrap() {
  await loadConfig()
  const adminPath = adminConfig.path
  document.title = siteConfig.value.title

  // If URL path starts with admin path, mount the admin SPA
  if (window.location.pathname === adminPath || window.location.pathname.startsWith(adminPath + '/')) {
    localStorage.setItem('admin_path', adminPath)
    const { mountAdmin } = await import('./admin/mount')
    mountAdmin(adminPath)
    return
  }

  if (location.pathname !== '/' && location.pathname !== '/index.html') {
    history.replaceState(null, '', '/#' + location.pathname + location.search)
  }
  createApp(App).mount('#app')
}

bootstrap()
