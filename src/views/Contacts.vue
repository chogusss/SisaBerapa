<script setup>
import { computed, onMounted, reactive, ref, nextTick } from 'vue'
import { supabase, run, getContacts, getDebts } from '../supabase'
import { rupiah, totalRemaining } from '../lib'

const list = ref([])
const error = ref('')
const formError = ref('')
const loading = ref(true)
const busy = ref(false)
const query = ref('')
const nameInput = ref(null)
const form = reactive({ id: null, name: '', phone: '', note: '' })
const reset = () => { Object.assign(form, { id: null, name: '', phone: '', note: '' }); formError.value = '' }
const shown = computed(() => list.value.filter(c => `${c.name} ${c.phone || ''}`.toLowerCase().includes(query.value.trim().toLowerCase())))

async function load() {
  loading.value = true
  error.value = ''
  try {
    const [contacts, debts] = await Promise.all([getContacts(), getDebts()])
    list.value = contacts.map(c => {
      const own = debts.filter(d => d.contact_id === c.id)
      return { ...c, hutang: totalRemaining(own, 'hutang'), piutang: totalRemaining(own, 'piutang') }
    })
  } catch (e) { error.value = e.message }
  finally { loading.value = false }
}
onMounted(load)

async function simpan() {
  if (busy.value) return
  busy.value = true
  formError.value = ''
  const row = { name: form.name.trim(), phone: form.phone.trim() || null, note: form.note.trim() || null }
  try {
    const table = supabase.from('contacts')
    await run(form.id ? table.update(row).eq('id', form.id) : table.insert(row))
    reset()
    await load()
  } catch (e) { formError.value = e.message }
  finally { busy.value = false }
}
async function ubah(c) {
  Object.assign(form, { id: c.id, name: c.name, phone: c.phone ?? '', note: c.note ?? '' })
  formError.value = ''
  await nextTick()
  nameInput.value?.focus()
}
</script>

<template>
  <header class="page-heading"><div><h1>Kontak</h1><p class="muted">Lihat saldo hutang dan piutang per orang.</p></div></header>
  <div class="split-layout contacts-layout">
    <section class="contact-list">
      <div class="section-head"><h2>Daftar kontak</h2><span v-if="!loading && !error" class="count">{{ shown.length }} kontak</span></div>
      <label class="search-field">Cari kontak<input v-model="query" placeholder="Nama atau nomor HP" /></label>
      <div v-if="error" class="error" role="alert"><p>Gagal memuat kontak: {{ error }}</p><button type="button" class="secondary" @click="load">Coba lagi</button></div>
      <p v-else-if="loading" class="loading" role="status">Memuat kontak...</p>
      <p v-else-if="!shown.length" class="empty">{{ query ? 'Tidak ada kontak yang cocok.' : 'Belum ada kontak. Isi formulir tambah kontak untuk memulai.' }}</p>
      <div v-else class="ledger-list">
        <div v-for="c in shown" :key="c.id" class="card item">
          <div><RouterLink :to="`/kontak/${c.id}`" class="contact-name"><strong>{{ c.name }}</strong></RouterLink><div v-if="c.phone" class="muted">{{ c.phone }}</div></div>
          <div class="right"><div class="muted">Hutang</div><strong>{{ rupiah(c.hutang) }}</strong><div class="muted">Piutang</div><strong>{{ rupiah(c.piutang) }}</strong><button type="button" class="link" :disabled="busy" @click="ubah(c)">Ubah</button></div>
        </div>
      </div>
    </section>
    <form class="card contact-form" @submit.prevent="simpan">
      <h2>{{ form.id ? 'Ubah kontak' : 'Tambah kontak' }}</h2>
      <label>Nama<input ref="nameInput" v-model="form.name" required pattern=".*\S.*" :disabled="busy" /></label>
      <label>Nomor HP (opsional)<input v-model="form.phone" type="tel" :disabled="busy" /></label>
      <label>Catatan (opsional)<textarea v-model="form.note" rows="3" :disabled="busy" /></label>
      <p v-if="formError" class="error" role="alert">{{ formError }}</p>
      <div class="row"><button type="submit" :disabled="busy">{{ busy ? 'Menyimpan...' : form.id ? 'Simpan perubahan' : 'Tambah kontak' }}</button><button v-if="form.id" type="button" class="secondary" :disabled="busy" @click="reset">Batal</button></div>
    </form>
  </div>
</template>
