<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { supabase, run, getContacts } from '../supabase'
import { isoDate, parseNominal, rupiah } from '../lib'

const props = defineProps({ debt: Object })
const emit = defineEmits(['saved', 'cancel'])
const contacts = ref([])
const error = ref('')
const contactError = ref('')
const loading = ref(true)
const busy = ref(false)
const form = reactive({
  type: props.debt?.type ?? 'hutang',
  contact_id: props.debt?.contact_id ?? '',
  amount: props.debt ? String(props.debt.amount) : '',
  debt_date: props.debt?.debt_date ?? isoDate(),
  due_date: props.debt?.due_date ?? '',
  description: props.debt?.description ?? '',
})
const newName = ref('')
const nominal = computed(() => parseNominal(form.amount))

async function loadContacts() {
  loading.value = true
  contactError.value = ''
  try { contacts.value = await getContacts() } catch (e) { contactError.value = e.message }
  finally { loading.value = false }
}
onMounted(loadContacts)

async function simpan() {
  if (busy.value) return
  error.value = ''
  if (!nominal.value) return (error.value = 'Nominal wajib lebih besar dari Rp0.')
  busy.value = true
  try {
    let contactId = form.contact_id
    if (contactId === 'baru') {
      const c = await run(supabase.from('contacts').insert({ name: newName.value.trim() }).select().single())
      contacts.value.push(c)
      contactId = form.contact_id = c.id
    }
    const row = {
      ...form,
      contact_id: contactId,
      amount: nominal.value,
      due_date: form.due_date || null,
      description: form.description.trim() || null,
    }
    const table = supabase.from('debts')
    await run(props.debt ? table.update(row).eq('id', props.debt.id) : table.insert(row))
    emit('saved')
  } catch (e) { error.value = e.message }
  finally { busy.value = false }
}
</script>

<template>
  <form class="card" @submit.prevent="simpan">
    <h2>{{ props.debt ? 'Ubah catatan' : 'Tambah catatan baru' }}</h2>
    <p v-if="loading" class="loading" role="status">Memuat daftar kontak...</p>
    <div v-if="contactError" class="error" role="alert"><p>Gagal memuat kontak: {{ contactError }}</p><button type="button" class="secondary" @click="loadContacts">Coba lagi</button></div>
    <div class="form-grid">
      <label>Jenis<select v-model="form.type" :disabled="busy"><option value="hutang">Hutang (saya berhutang)</option><option value="piutang">Piutang (orang berhutang ke saya)</option></select></label>
      <label>Kontak<select v-model="form.contact_id" required :disabled="loading || busy"><option value="" disabled>Pilih kontak</option><option value="baru">+ Kontak baru</option><option v-for="c in contacts" :key="c.id" :value="c.id">{{ c.name }}</option></select></label>
      <label v-if="form.contact_id === 'baru'" class="full-width">Nama kontak baru<input v-model="newName" required pattern=".*\S.*" :disabled="busy" /></label>
      <label class="full-width">Nominal (Rp)<input v-model="form.amount" inputmode="numeric" required :disabled="busy" /><small>{{ rupiah(nominal) }}</small></label>
      <label>Tanggal<input v-model="form.debt_date" type="date" required :disabled="busy" /></label>
      <label>Jatuh tempo (opsional)<input v-model="form.due_date" type="date" :min="form.debt_date" :disabled="busy" /></label>
      <label class="full-width">Keterangan (opsional)<textarea v-model="form.description" rows="3" :disabled="busy" /></label>
    </div>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <div class="row"><button type="submit" :disabled="busy || loading">{{ busy ? 'Menyimpan...' : 'Simpan catatan' }}</button><button type="button" class="secondary" :disabled="busy" @click="emit('cancel')">Batal</button></div>
  </form>
</template>
