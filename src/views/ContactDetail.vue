<script setup>
import { computed, onMounted, ref } from 'vue'
import { supabase, run, fetchAll } from '../supabase'
import { rupiah, tanggal, totalRemaining } from '../lib'
import DebtList from '../components/DebtList.vue'

const props = defineProps({ id: String })
const contact = ref(null)
const debts = ref([])
const payments = ref([])
const error = ref('')
const loading = ref(true)
const hutang = computed(() => totalRemaining(debts.value, 'hutang'))
const piutang = computed(() => totalRemaining(debts.value, 'piutang'))

async function load() {
  loading.value = true
  error.value = ''
  try {
    contact.value = await run(supabase.from('contacts').select('*').eq('id', props.id).single())
    debts.value = await fetchAll(() => supabase.from('debt_summary').select('*').eq('contact_id', props.id).order('debt_date').order('id'))
    payments.value = await fetchAll(() => supabase.from('payments').select('*, debts!inner(type, contact_id, deleted_at)').eq('debts.contact_id', props.id).is('debts.deleted_at', null).order('paid_at').order('id'))
  } catch (e) { error.value = e.message }
  finally { loading.value = false }
}
onMounted(load)
</script>

<template>
  <RouterLink class="back-link" to="/kontak">Kembali ke kontak</RouterLink>
  <div v-if="error" class="error" role="alert"><p>Gagal memuat kontak: {{ error }}</p><button type="button" class="secondary" @click="load">Coba lagi</button></div>
  <p v-else-if="loading" class="loading" role="status">Memuat detail kontak...</p>
  <template v-else-if="contact">
    <header class="page-heading"><div><h1>{{ contact.name }}</h1><p v-if="contact.phone || contact.note" class="muted">{{ [contact.phone, contact.note].filter(Boolean).join(' / ') }}</p></div></header>
    <section class="totals" aria-label="Saldo kontak">
      <div class="card balance balance-primary"><span class="balance-label">Sisa hutang</span><b>{{ rupiah(hutang) }}</b></div>
      <div class="card balance balance-secondary"><span class="balance-label">Sisa piutang</span><b>{{ rupiah(piutang) }}</b></div>
    </section>
    <div class="detail-columns">
      <section><div class="section-head"><h2>Catatan</h2><span class="count">{{ debts.length }} catatan</span></div><DebtList :rows="debts" empty="Belum ada catatan untuk kontak ini." /></section>
      <section>
        <div class="section-head"><h2>Pembayaran</h2><span class="count">{{ payments.length }} pembayaran</span></div>
        <p v-if="!payments.length" class="empty">Belum ada pembayaran untuk kontak ini.</p>
        <div v-else class="ledger-list">
          <RouterLink v-for="p in payments" :key="p.id" :to="`/catatan/${p.debt_id}`" class="card item"><div><strong>{{ tanggal(p.paid_at) }}</strong><div class="muted">{{ p.debts.type === 'hutang' ? 'Hutang' : 'Piutang' }}<template v-if="p.note"> / {{ p.note }}</template></div></div><strong class="right">{{ rupiah(p.amount) }}</strong></RouterLink>
        </div>
      </section>
    </div>
  </template>
</template>
