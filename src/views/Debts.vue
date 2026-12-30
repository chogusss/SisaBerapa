<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { getDebts } from '../supabase'
import { filterDebts, isoDate, toCsv } from '../lib'
import DebtList from '../components/DebtList.vue'
import DebtForm from '../components/DebtForm.vue'

const rows = ref([])
const error = ref('')
const loading = ref(true)
const adding = ref(false)
const f = reactive({ type: 'hutang', q: '', state: '', from: '', to: '' })
const shown = computed(() => filterDebts(rows.value, f))
const hasFilter = computed(() => !!(f.q || f.state || f.from || f.to))
const resetFilter = () => Object.assign(f, { q: '', state: '', from: '', to: '' })

async function load() {
  loading.value = true
  error.value = ''
  try { rows.value = await getDebts() } catch (e) { error.value = e.message }
  finally { loading.value = false }
}
const saved = () => { adding.value = false; load() }
onMounted(load)

function ekspor() {
  const url = URL.createObjectURL(new Blob(['\ufeff' + toCsv(shown.value)], { type: 'text/csv;charset=utf-8' }))
  const a = Object.assign(document.createElement('a'), { href: url, download: `${f.type}-${isoDate()}.csv` })
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
</script>

<template>
  <header class="page-heading"><div><h1>Catatan</h1><p class="muted">Kelola hutang dan piutang Anda.</p></div><button v-if="!adding" type="button" @click="adding = true">+ Tambah catatan</button></header>
  <DebtForm v-if="adding" @saved="saved" @cancel="adding = false" />
  <div class="tabs" role="group" aria-label="Jenis catatan">
    <button v-for="t in ['hutang', 'piutang']" :key="t" type="button" :class="{ secondary: f.type !== t }" :aria-pressed="f.type === t" @click="f.type = t">{{ t === 'hutang' ? 'Hutang' : 'Piutang' }}</button>
  </div>
  <div class="card filters">
    <label>Cari kontak <input v-model="f.q" placeholder="Nama kontak" /></label>
    <label>Status <select v-model="f.state"><option value="">Semua status</option><option v-for="s in ['Belum lunas', 'Sebagian', 'Lunas', 'Terlambat']" :key="s">{{ s }}</option></select></label>
    <label>Dari tanggal <input v-model="f.from" type="date" /></label>
    <label>Sampai tanggal <input v-model="f.to" type="date" :min="f.from || undefined" /></label>
    <button type="button" class="secondary" :disabled="loading || !shown.length" @click="ekspor">Ekspor CSV</button>
  </div>
  <div v-if="error" class="error" role="alert"><p>Gagal memuat catatan: {{ error }}</p><button class="secondary" type="button" @click="load">Coba lagi</button></div>
  <p v-else-if="loading" class="loading" role="status">Memuat catatan...</p>
  <template v-else>
    <div class="section-head"><h2>{{ shown.length }} catatan</h2><button v-if="hasFilter" type="button" class="link" @click="resetFilter">Hapus filter</button></div>
    <DebtList :rows="shown" :empty="hasFilter ? 'Tidak ada catatan yang cocok dengan filter.' : 'Belum ada catatan untuk jenis ini. Tambah catatan untuk mulai mencatat.'" />
  </template>
</template>
