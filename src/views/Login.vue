<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { supabase } from '../supabase'

const router = useRouter()
const email = ref('')
const password = ref('')
const error = ref('')
const busy = ref(false)

async function masuk() {
  busy.value = true
  error.value = ''
  try {
    const { error: e } = await supabase.auth.signInWithPassword({ email: email.value.trim(), password: password.value })
    if (e) throw e
    await router.push('/')
  } catch (e) {
    error.value = e.status === 429 ? 'Terlalu banyak percobaan, coba lagi nanti.' : 'Gagal masuk: ' + e.message
  } finally { busy.value = false }
}
</script>

<template>
  <div class="auth-layout">
    <section class="auth-intro">
      <h1>Berapa sisanya?</h1>
      <p>Catat hutang, piutang, dan pembayaran dalam satu tempat.</p>
    </section>
    <section class="auth-form" aria-labelledby="login-heading">
      <h2 id="login-heading">Masuk ke akun</h2>
      <form @submit.prevent="masuk">
        <label>Email <input v-model="email" type="email" autocomplete="username" placeholder="nama@email.com" required /></label>
        <label>Kata sandi <input v-model="password" type="password" autocomplete="current-password" required /></label>
        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <button :disabled="busy" type="submit">{{ busy ? 'Sedang masuk...' : 'Masuk' }}</button>
      </form>
    </section>
  </div>
</template>
