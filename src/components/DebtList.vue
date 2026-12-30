<script setup>
import { rupiah, tanggal, status, isLate } from '../lib'
defineProps({ rows: { type: Array, default: () => [] }, empty: { type: String, default: 'Belum ada catatan.' } })
</script>

<template>
  <p v-if="!rows.length" class="empty">{{ empty }}</p>
  <div v-else class="ledger-list">
    <RouterLink v-for="d in rows" :key="d.id" :to="`/catatan/${d.id}`" class="card item">
      <div>
        <strong>{{ d.contact_name }}</strong>
        <div class="muted">{{ d.type === 'hutang' ? 'Hutang' : 'Piutang' }} / {{ tanggal(d.debt_date) }}</div>
        <div v-if="d.due_date" class="muted">Jatuh tempo {{ tanggal(d.due_date) }}</div>
      </div>
      <div class="right">
        <strong>{{ rupiah(d.remaining) }}</strong>
        <div class="statuses">
          <span class="badge" :class="{ ok: Number(d.remaining) <= 0 }">{{ status(d) }}</span>
          <span v-if="isLate(d)" class="badge late">Terlambat</span>
        </div>
      </div>
    </RouterLink>
  </div>
</template>
