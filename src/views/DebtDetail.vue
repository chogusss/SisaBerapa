<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { supabase, run } from '../supabase'
import { isLate, isoDate, parseNominal, rupiah, status, tanggal } from '../lib'
import DebtForm from '../components/DebtForm.vue'

const props = defineProps({ id: String })
const router = useRouter()
const debt = ref(null)
const payments = ref([])
const error = ref('')
const loading = ref(true)
const editing = ref(false)
const busy = ref(false)
const pay = reactive({ paid_at: isoDate(), amount: '', note: '' })
const nominal = computed(() => parseNominal(pay.amount))
const progress = computed(() => debt.value && debt.value.amount > 0 ? Math.max(0, Math.min(100, Math.round((Number(debt.value.paid) / Number(debt.value.amount)) * 100))) : 0)

async function load() {
  loading.value = true
  error.value = ''
  try {
    debt.value = await run(supabase.from('debt_summary').select('*').eq('id', props.id).single())
    payments.value = await run(supabase.from('payments').select('*').eq('debt_id', props.id).order('paid_at'))
  } catch (e) { error.value = e.message }
  finally { loading.value = false }
}
onMounted(load)

async function action(fn) {
  if (busy.value) return
  error.value = ''
  busy.value = true
  try { await fn() } catch (e) { error.value = e.message }
  finally { busy.value = false }
}
const bayar = () => action(async () => {
  if (!nominal.value || nominal.value > debt.value.remaining) throw new Error('Nominal harus antara Rp1 dan sisa tagihan.')
  await run(supabase.from('payments').insert({ debt_id: props.id, amount: nominal.value, paid_at: pay.paid_at, note: pay.note.trim() || null }))
  pay.amount = pay.note = ''
  await load()
})
const hapusBayar = p => confirm(`Hapus pembayaran ${rupiah(p.amount)}?`) && action(async () => {
  await run(supabase.from('payments').delete().eq('id', p.id))
  await load()
})
const hapus = () => confirm('Hapus catatan ini?') && action(async () => {
  await run(supabase.from('debts').update({ deleted_at: new Date().toISOString() }).eq('id', props.id))
  router.push('/catatan')
})
const saved = () => { editing.value = false; load() }
</script>

<template>
  <RouterLink class="back-link" to="/catatan">Kembali ke catatan</RouterLink>
  <div v-if="error" class="error" role="alert"><p>{{ error }}</p><button v-if="!debt" type="button" class="secondary" @click="load">Coba lagi</button></div>
  <p v-if="loading" class="loading" role="status">Memuat detail catatan...</p>
  <template v-else-if="debt">
    <header class="page-heading"><div><p class="muted">{{ debt.type === 'hutang' ? 'Hutang ke' : 'Piutang dari' }}</p><h1>{{ debt.contact_name }}</h1></div><RouterLink class="button secondary" :to="`/kontak/${debt.contact_id}`">Lihat kontak</RouterLink></header>
    <DebtForm v-if="editing" :debt="debt" @saved="saved" @cancel="editing = false" />
    <div class="detail-columns">
      <section class="card detail-card" v-if="!editing">
        <div><span class="muted">Sisa pembayaran</span><strong class="detail-value">{{ rupiah(debt.remaining) }}</strong></div>
        <div class="statuses"><span class="badge" :class="{ ok: debt.remaining <= 0 }">{{ status(debt) }}</span><span v-if="isLate(debt)" class="badge late">Terlambat</span></div>
        <div class="payment-progress"><div class="section-head"><span class="muted">Sudah dibayar {{ progress }}%</span><strong>{{ rupiah(debt.paid) }}</strong></div><progress :value="progress" max="100" aria-label="Persentase pembayaran"></progress></div>
        <div class="detail-meta"><div><span class="muted">Nominal awal</span><strong>{{ rupiah(debt.amount) }}</strong></div><div><span class="muted">Tanggal catatan</span><strong>{{ tanggal(debt.debt_date) }}</strong></div><div><span class="muted">Jatuh tempo</span><strong>{{ debt.due_date ? tanggal(debt.due_date) : 'Tidak ditentukan' }}</strong></div></div>
        <p v-if="debt.description">{{ debt.description }}</p>
        <div class="row"><button type="button" class="secondary" :disabled="busy" @click="editing = true">Ubah catatan</button><button type="button" class="danger" :disabled="busy" @click="hapus">Hapus catatan</button></div>
      </section>
      <form v-if="debt.remaining > 0 && !editing" class="card" @submit.prevent="bayar">
        <h2>Catat pembayaran</h2>
        <label>Tanggal pembayaran<input v-model="pay.paid_at" type="date" required :disabled="busy" /></label>
        <label>Nominal (Rp)<input v-model="pay.amount" inputmode="numeric" required :disabled="busy" /><small>{{ rupiah(nominal) }}</small></label>
        <label>Catatan (opsional)<input v-model="pay.note" :disabled="busy" /></label>
        <div class="row"><button type="submit" :disabled="busy">{{ busy ? 'Menyimpan...' : 'Simpan pembayaran' }}</button><button type="button" class="secondary" :disabled="busy" @click="pay.amount = String(debt.remaining)">Lunasi semua</button></div>
      </form>
    </div>
    <div class="section-head"><h2>Riwayat pembayaran</h2><span class="count">{{ payments.length }} pembayaran</span></div>
    <p v-if="!payments.length" class="empty">Belum ada pembayaran tercatat.</p>
    <div v-else class="ledger-list"><div v-for="p in payments" :key="p.id" class="card item"><div><strong>{{ rupiah(p.amount) }}</strong><div class="muted">{{ tanggal(p.paid_at) }}<template v-if="p.note"> / {{ p.note }}</template></div></div><button type="button" class="link" :disabled="busy" @click="hapusBayar(p)">Hapus</button></div></div>
  </template>
</template>
