import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import api from '../api'

function notifyReaders() {
  try { localStorage.setItem('sudo-posts-updated',String(Date.now())) } catch { /* Refresh on focus */ }
}

export interface PostSummary {
  id: string
  title: string
  date: string
  subtitle?: string
  summary?: string
  tags?: string[]
  cover?: string
  status: 'publish' | 'draft'
  pinned?: boolean
}

export interface PostDetail {
  id: string
  title: string
  content: string
  meta: {
    date: string
    subtitle: string
    summary: string
    tags: string[]
    cover: string
    status: 'publish' | 'draft'
    pinned?: boolean
  }
}

export const usePostsStore = defineStore('posts', () => {
  const posts = ref<PostSummary[]>([])
  const currentPost = ref<PostDetail | null>(null)
  const loading = ref(false)

  const publishedPosts = computed(() => posts.value.filter((p) => p.status === 'publish'))
  const draftPosts = computed(() => posts.value.filter((p) => p.status === 'draft'))

  async function fetchPosts() {
    loading.value = true
    try {
      const { data } = await api.get('/posts')
      posts.value = data
    } finally {
      loading.value = false
    }
  }

  async function fetchPost(id: string) {
    loading.value = true
    try {
      const { data } = await api.get(`/posts/${id}`)
      currentPost.value = data
      return data
    } finally {
      loading.value = false
    }
  }

  async function createPost(postData: {
    title: string
    content?: string
    tags?: string[]
    cover?: string
    status?: string
    date?: string
    subtitle?: string
    summary?: string
  }) {
    const { data } = await api.post('/posts', postData)
    if (data.status==='publish') notifyReaders()
    await fetchPosts()
    return data
  }

  async function updatePost(
    id: string,
    postData: {
      title?: string
      content?: string
      pinned?: boolean
      tags?: string[]
      cover?: string
      status?: string
      date?: string
      subtitle?: string
      summary?: string
    },
  ) {
    const { data } = await api.put(`/posts/${id}`, postData)
    notifyReaders()
    await fetchPosts()
    return data
  }

  async function deletePost(id: string) {
    await api.delete(`/posts/${id}`)
    notifyReaders()
    await fetchPosts()
  }

  async function togglePin(id: string, pinned: boolean) {
    await api.put(`/posts/${id}`, { pinned })
    notifyReaders()
    await fetchPosts()
  }

  return {
    posts,
    currentPost,
    loading,
    publishedPosts,
    draftPosts,
    fetchPosts,
    fetchPost,
    createPost,
    updatePost,
    deletePost,
    togglePin,
  }
})
