import { onMounted, onUnmounted } from 'vue'

declare global {
  interface Window {
    twikoo?: { init: (opts: Record<string, unknown>) => void | Promise<void> }
  }
}

let loading: Promise<void> | undefined

function loadTwikoo() {
  if (window.twikoo) return Promise.resolve()
  if (!loading) {
    loading = new Promise<void>((resolve, reject) => {
      const script = document.createElement('script')
      script.src = 'https://cdn.jsdelivr.net/npm/twikoo@1.7.14/dist/twikoo.min.js'
      script.onload = () => resolve()
      script.onerror = () => {
        loading = undefined
        script.remove()
        reject(new Error('Unable to load comments'))
      }
      document.head.appendChild(script)
    })
  }
  return loading
}

export function useComments(envId: string | undefined, el: string, path: string) {
  let active = true
  onUnmounted(() => { active = false })
  onMounted(async () => {
    if (!envId) return
    try {
      await loadTwikoo()
      if (active) await window.twikoo?.init({ envId, el, path, lang: 'en' })
    } catch (error) {
      console.warn('Comments unavailable', error)
    }
  })
}
