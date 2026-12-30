<script setup>
import { computed, onMounted, ref } from 'vue'
import { getDebts } from '../supabase'
import { addDays, isLate, isoDate, rupiah, totalRemaining } from '../lib'
import DebtList from '../components/DebtList.vue'
import DebtForm from '../components/DebtForm.vue'

const rows = ref([])
const error = ref('')
const loading = ref(true)
const adding = ref(false)
const byDue = (a, b) => (a.due_date || '').localeCompare(b.due_date || '')
const outstanding = computed(() => rows.value.filter(d => d.remaining > 0))
const late = computed(() => rows.value.filter(d => isLate(d)).sort(byDue))
const soon = computed(() => rows.value.filter(d => d.remaining > 0 && d.due_date >= isoDate() && d.due_date <= addDays(7)).sort(byDue))
const countType = type => outstanding.value.filter(d => d.type === type).length
const today = computed(() => new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date()))

async function load() {
  loading.value = true
  error.value = ''
  try { rows.value = await getDebts() } catch (e) { error.value = e.message }
  finally { loading.value = false }
}
const saved = () => { adding.value = false; load() }
onMounted(load)
</script>

<template>
  <header class="page-heading">
    <div><p class="muted">{{ today }}</p><h1>Ringkasan</h1></div>
    <button v-if="!adding" type="button" @click="adding = true">+ Tambah catatan</button>
  </header>
  <DebtForm v-if="adding" @saved="saved" @cancel="adding = false" />
  <div v-if="error" class="error" role="alert"><p>Gagal memuat catatan: {{ error }}</p><button class="secondary" type="button" @click="load">Coba lagi</button></div>
  <p v-else-if="loading" class="loading" role="status">Memuat ringkasan keuangan...</p>
  <template v-else>
    <section class="totals" aria-label="Sisa hutang dan piutang">
      <div class="card balance balance-primary">
        <span class="balance-label">Sisa hutang</span>
        <b>{{ rupiah(totalRemaining(rows, 'hutang')) }}</b>
        <span class="muted">{{ countType('hutang') }} catatan belum lunas</span>
      </div>
      <div class="card balance balance-secondary">
        <span class="balance-label">Sisa piutang</span>
        <b>{{ rupiah(totalRemaining(rows, 'piutang')) }}</b>
        <span class="muted">{{ countType('piutang') }} catatan belum lunas</span>
      </div>
    </section>
    <div class="section-head"><h2>Jadwal pembayaran</h2><RouterLink to="/catatan">Semua catatan</RouterLink></div>
    <div class="dashboard-queue">
      <section class="queue-section queue-overdue">
        <div class="section-head"><h3>Terlambat</h3><span class="count">{{ late.length }} catatan</span></div>
        <DebtList :rows="late" empty="Tidak ada pembayaran yang lewat jatuh tempo." />
      </section>
      <section class="queue-section queue-upcoming">
        <div class="section-head"><h3>7 hari ke depan</h3><span class="count">{{ soon.length }} catatan</span></div>
        <DebtList :rows="soon" empty="Tidak ada pembayaran yang jatuh tempo dalam 7 hari ke depan." />
      </section>
    </div>
  </template>
</template>
