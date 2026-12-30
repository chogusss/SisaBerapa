<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { supabase } from './supabase'

const route = useRoute()
const router = useRouter()
const isLogin = computed(() => route.path === '/login')
const signingOut = ref(false)
const error = ref('')
let initialTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
try {
  const saved = localStorage.getItem('sisaberapa-theme')
  if (saved === 'dark' || saved === 'light') initialTheme = saved
} catch {}
const theme = ref(initialTheme)
watch(theme, (value) => {
  document.documentElement.dataset.theme = value
  try { localStorage.setItem('sisaberapa-theme', value) } catch {}
}, { immediate: true })
const toggleTheme = () => { theme.value = theme.value === 'dark' ? 'light' : 'dark' }
const focusMain = () => document.getElementById('main-content')?.focus()
const links = [
  { to: '/', label: 'Ringkasan' },
  { to: '/catatan', label: 'Catatan' },
  { to: '/kontak', label: 'Kontak' },
]
const isActive = (to) => to === '/' ? route.path === '/' : route.path === to || route.path.startsWith(to + '/')

async function keluar() {
  signingOut.value = true
  error.value = ''
  try {
    const { error: signOutError } = await supabase.auth.signOut()
    if (signOutError) throw signOutError
    await router.replace('/login')
  } catch (e) {
    error.value = 'Gagal keluar. ' + e.message
  } finally { signingOut.value = false }
}
</script>

<template>
  <div class="app-shell" :class="{ 'auth-shell': isLogin }">
    <a class="skip-link" href="#main-content" @click.prevent="focusMain">Lewati ke konten</a>
    <header class="app-header">
      <div class="app-header-inner">
        <RouterLink v-if="!isLogin" class="wordmark" to="/" aria-label="SisaBerapa"><span class="brand-mark" aria-hidden="true">S</span><span>Sisa<span class="brand-accent">Berapa</span></span></RouterLink>
        <div v-else class="wordmark"><span class="brand-mark" aria-hidden="true">S</span><span>Sisa<span class="brand-accent">Berapa</span></span></div>
        <nav v-if="!isLogin" class="primary-nav" aria-label="Navigasi utama">
          <RouterLink v-for="link in links" :key="link.to" :to="link.to" :class="{ 'nav-current': isActive(link.to) }" :aria-current="isActive(link.to) ? 'page' : undefined">{{ link.label }}</RouterLink>
        </nav>
        <div class="header-actions">
          <button type="button" class="quiet theme-switch" :aria-label="theme === 'dark' ? 'Aktifkan tema terang' : 'Aktifkan tema gelap'" @click="toggleTheme">{{ theme === 'dark' ? 'Terang' : 'Gelap' }}</button>
          <button v-if="!isLogin" type="button" class="quiet logout" :disabled="signingOut" @click="keluar">{{ signingOut ? 'Keluar...' : 'Keluar' }}</button>
        </div>
      </div>
      <p v-if="error" class="header-error error" role="alert">{{ error }}</p>
    </header>
    <main id="main-content" tabindex="-1" :class="{ 'auth-main': isLogin }"><RouterView :key="route.path" /></main>
  </div>
</template>
