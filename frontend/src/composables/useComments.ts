import { onMounted, onUnmounted } from 'vue'

declare global {
  interface Window {
    twikoo?: { init: (opts: Record<string, unknown>) => void | Promise<void> }
  }
}

import { award } from './world'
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
  let pending: HTMLTextAreaElement | undefined
  function submit(e: Event) {
    const target = e.target as HTMLElement
    if (e instanceof KeyboardEvent && (!(e.ctrlKey || e.metaKey) || e.key !== 'Enter')) return
    if (e instanceof MouseEvent && !target.closest('button.el-button--primary')) return
    const field = target.closest('.tk-submit')?.querySelector('textarea')
    if (field?.value.trim()) pending = field
  }
  const events = new AbortController()
  onUnmounted(() => { active = false; events.abort() })
  onMounted(async () => {
    if (!envId) return
    try {
      await loadTwikoo()
      if (!active) return
      for (const type of ['click','keyup']) document.querySelector(el)?.addEventListener(type,submit,{capture:true,signal:events.signal})
      await window.twikoo?.init({ envId, el, path, lang: 'en', onCommentLoaded() {
        // Twikoo clears its draft and reloads the thread after accepting a submission.
        if (active && pending && !pending.value) award('voice')
        pending = undefined
      } })
    } catch (error) {
      console.warn('Comments unavailable', error)
    }
  })
}
