<script setup lang="ts">
import { useComments } from '../../composables/useComments'
import { ref, reactive } from 'vue'
import { siteConfig } from '../../data/config'
import type { Friend } from '../../types'

const props = defineProps<{
  friends: Friend[]
  twikooEnvId?: string
}>()

// ── Application form ──
const broken = ref(new Set<string>())
const siteUrl = window.location.origin
const showForm = ref(false)
const applying = ref(false)
const submitted = ref(false)
const submitError = ref('')

const applyForm = reactive({
  name: '',
  url: '',
  avatar: '',
  description: '',
  thumbnail: '',
})

async function handleApply() {
  if (!applyForm.name || !applyForm.url) {
    submitError.value = 'Enter the site name and URL.'
    return
  }
  applying.value = true
  submitError.value = ''
  try {
    const resp = await fetch('/api/friends/apply', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: applyForm.name.trim(),
        url: applyForm.url.trim(),
        avatar: applyForm.avatar.trim(),
        description: applyForm.description.trim(),
        thumbnail: applyForm.thumbnail.trim(),
      }),
    })
    if (resp.ok) {
      submitted.value = true
    } else {
      const err = await resp.json()
      submitError.value = err.error || 'Unable to submit. Please try again.'
    }
  } catch {
    submitError.value = 'Connection failed. Please try again.'
  } finally {
    applying.value = false
  }
}

useComments(props.twikooEnvId, '#tcomment-friends', '/friends')

</script>

<template>
  <div class="friends-page">
    <div class="friends-content">
      <div class="header">
        Friends
      </div>
      <div class="grid">
        <a
          v-for="friend in friends"
          :key="friend.id"
          :href="friend.url"
          target="_blank"
          rel="noopener"
          class="friend-card"
        >
          <img v-if="friend.thumbnail && !broken.has(friend.thumbnail)" :src="friend.thumbnail" alt="" class="thumbnail" @error="broken.add(friend.thumbnail)" />
          <div class="card-body">
            <div class="card-header">
              <img v-if="friend.avatar && !broken.has(friend.avatar)" :src="friend.avatar" alt="" class="card-avatar" @error="broken.add(friend.avatar)" />
              <span v-else class="card-avatar initials" aria-hidden="true">{{ friend.name.slice(0, 1).toUpperCase() }}</span>
              <h3 class="card-name">{{ friend.name }}</h3>
            </div>
            <p class="card-desc">{{ friend.description }}</p>
          </div>
          <span class="visit-hint">Visit &rarr;</span>
        </a>
      </div>

      <!-- Site details -->
      <div class="my-link-section">
        <div class="my-link-title">Link to this site</div>
        <div class="my-link-code">
          <p><span class="label">Name</span>     {{ siteConfig.title }}</p>
          <p><span class="label">Link</span>     {{ siteUrl }}</p>
          <p v-if="siteConfig.avatar"><span class="label">Avatar</span>   {{ siteConfig.avatar }}</p>
          <p v-if="siteConfig.bio"><span class="label">Desc</span>     {{ siteConfig.bio.split('\n')[0] }}</p>
        </div>
      </div>

      <!-- Link request -->
      <div class="apply-section">
        <button type="button" :aria-expanded="showForm" class="apply-toggle" @click="showForm = !showForm">
          <span class="apply-title">Request a link <span class="owo">{{ showForm ? '▼' : '▶' }}</span></span>
        </button>
        <form v-if="showForm" class="apply-form" @submit.prevent="handleApply">
          <div class="form-row">
            <label class="form-label">Site name <span class="required">*</span></label>
            <input v-model="applyForm.name" type="text" class="form-input" placeholder="Your site name" required />
          </div>
          <div class="form-row">
            <label class="form-label">Site URL <span class="required">*</span></label>
            <input v-model="applyForm.url" type="url" class="form-input" placeholder="https://..." required />
          </div>
          <div class="form-row">
            <label class="form-label">Avatar URL</label>
            <input v-model="applyForm.avatar" type="url" class="form-input" placeholder="https://...avatar.png" />
          </div>
          <div class="form-row">
            <label class="form-label">Description</label>
            <input v-model="applyForm.description" type="text" class="form-input" placeholder="A short description of your site" />
          </div>
          <div class="form-row">
            <label class="form-label">Thumbnail URL</label>
            <input v-model="applyForm.thumbnail" type="url" class="form-input" placeholder="https://...thumbnail.png" />
          </div>
          <button type="submit" class="apply-btn" :disabled="applying || submitted">
            {{ applying ? 'Sending…' : submitted ? 'Sent ✓' : 'Submit request' }}
          </button>
          <p v-if="submitError" class="apply-error">{{ submitError }}</p>
        </form>
      </div>

      <hr class="divider" />

      <!-- Comments -->
      <div id="tcomment-friends" class="comment-section" />
    </div>
  </div>
</template>

<style scoped>
.friends-page {
  height: 100%;
  padding: clamp(1rem, 5vw, 2rem);
}

.friends-content {
  max-width: 960px;
  margin: 0 auto;
  padding-bottom: 1rem;
}

.header {
  color: var(--green);
  font-weight: bold;
  margin-bottom: 1.5rem;
  font-size: 1.2em;
  text-align: center;
}

.header-icon {
  margin-right: 0.4em;
}

.count {
  color: var(--gray);
  font-weight: normal;
  font-size: 0.9em;
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(285px, 100%), 1fr));
  gap: 1rem;
}

.friend-card {
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  border: 1px solid var(--dark-gray);
  border-radius: 6px;
  overflow: hidden;
  text-decoration: none;
  color: inherit;
  transition: border-color 0.2s, background 0.2s, transform .25s;
  background: rgba(0, 0, 0, 0.1);
}

.friend-card:hover {
  transform: translateY(-3px);
  border-color: var(--green);
  background: rgba(113, 243, 217, 0.06);
}

.thumbnail {
  width: 100%;
  height: 120px;
  object-fit: cover;
}

.card-body {
  padding: 0.8em 1em;
  flex: 1;
  overflow-wrap: anywhere;
}

.card-header {
  display: flex;
  align-items: center;
  gap: 0.6em;
  margin-bottom: 0.5em;
}

.card-avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  flex-shrink: 0;
}

.initials {
  display: grid;
  place-items: center;
  background: linear-gradient(135deg, var(--green), var(--blue));
  color: var(--bg);
  font-weight: bold;
}
.card-name {
  color: var(--yellow);
  font-size: 1em;
  font-weight: 600;
}

.card-desc {
  color: var(--gray);
  font-size: 0.9em;
  line-height: 1.5;
}

.visit-hint {
  display: block;
  text-align: right;
  padding: 0 1em 0.8em;
  color: var(--blue);
  font-size: 0.85em;
}

.friend-card:hover .visit-hint {
  color: var(--green);
}

/* ── Site details ── */
.my-link-section {
  max-width: 480px;
  margin: 2.5em auto 1em;
}

.my-link-title {
  color: var(--green);
  font-weight: bold;
  font-size: 1em;
  margin-bottom: 0.6rem;
  text-align: center;
}

.owo {
  color: var(--yellow);
  font-weight: normal;
}

.my-link-code {
  overflow-wrap: anywhere;
  background: rgba(0, 0, 0, 0.2);
  border: 1px solid var(--dark-gray);
  border-radius: 4px;
  padding: 0.8em 1em;
  font-family: var(--font);
  font-size: 0.82em;
  color: var(--fg);
  line-height: 1.9;
}

.my-link-code p {
  margin: 0;
}

.label {
  color: var(--green);
}

/* ── Divider ── */
.divider {
  border: none;
  border-top: 1px solid var(--dark-gray);
  margin: 1.5em 0;
}

/* ── Application form ── */
.apply-section {
  max-width: 480px;
  margin: 0 auto;
}

.apply-toggle {
  width: 100%;
  font: inherit;
  background: none;
  border: 0;
  cursor: pointer;
  padding: 0.5em 0;
  text-align: center;
  user-select: none;
}

.apply-title {
  color: var(--green);
  font-weight: bold;
  font-size: 0.95em;
}

.apply-form {
  background: rgba(0, 0, 0, 0.2);
  border: 1px solid var(--dark-gray);
  border-radius: 4px;
  padding: 1em 1.2em;
  margin-top: 0.6em;
}

.form-row {
  margin-bottom: 0.8em;
}

.form-label {
  display: block;
  color: var(--gray);
  font-size: 0.8em;
  margin-bottom: 0.3em;
}

.required {
  color: var(--red);
}

.form-input {
  width: 100%;
  padding: 0.5em 0.7em;
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid var(--dark-gray);
  border-radius: 3px;
  color: var(--fg);
  font-family: var(--font);
  font-size: 0.85em;
  outline: none;
  transition: border-color 0.2s;
  box-sizing: border-box;
}

.form-input:focus {
  border-color: var(--green);
}

.apply-btn {
  display: block;
  width: 100%;
  padding: 0.6em;
  background: var(--green);
  color: var(--bg);
  border: none;
  border-radius: 3px;
  font-family: var(--font);
  font-size: 0.9em;
  font-weight: bold;
  cursor: pointer;
  transition: opacity 0.2s;
}

.apply-btn:hover:not(:disabled) {
  opacity: 0.85;
}

.apply-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.apply-error {
  color: var(--red);
  font-size: 0.8em;
  margin-top: 0.5em;
  text-align: center;
}

/* ── Comments ── */
.comment-section {
  width: 100%;
}
</style>
