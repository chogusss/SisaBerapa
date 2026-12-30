export const rupiah = (n) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n || 0)

export const parseNominal = (s) => Number(String(s).replace(/\D/g, '').slice(0, 15))

// Tanggal lokal (bukan UTC) dalam format YYYY-MM-DD
export const isoDate = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export const addDays = (n, from = new Date()) => {
  const d = new Date(from)
  d.setDate(d.getDate() + n)
  return isoDate(d)
}

export const tanggal = (s) =>
  s ? new Date(`${s}T00:00:00`).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-'

export const status = (d) => (d.remaining <= 0 ? 'Lunas' : d.paid > 0 ? 'Sebagian' : 'Belum lunas')

export const isLate = (d, today = isoDate()) => d.remaining > 0 && !!d.due_date && d.due_date < today

export function filterDebts(rows, { type, q = '', state = '', from = '', to = '' }) {
  const s = q.trim().toLowerCase()
  return rows.filter(
    (d) =>
      (!type || d.type === type) &&
      (!s || d.contact_name.toLowerCase().includes(s)) &&
      (!state || (state === 'Terlambat' ? isLate(d) : status(d) === state)) &&
      (!from || d.debt_date >= from) &&
      (!to || d.debt_date <= to),
  )
}

export const totalRemaining = (rows, type) =>
  rows.filter((d) => d.type === type).reduce((sum, d) => sum + d.remaining, 0)

// Pemisah ";" agar langsung rapi di Excel berlocale Indonesia
export function toCsv(rows) {
  const cell = (v) => {
    let s = String(v ?? '')
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}` // cegah formula injection
    return `"${s.replaceAll('"', '""')}"`
  }
  const head = ['Jenis', 'Nama', 'Tanggal', 'Jatuh tempo', 'Nominal', 'Dibayar', 'Sisa', 'Status', 'Terlambat', 'Keterangan']
  const body = rows.map((d) => [
    d.type, d.contact_name, d.debt_date, d.due_date, d.amount, d.paid, d.remaining,
    status(d), isLate(d) ? 'Ya' : 'Tidak', d.description,
  ])
  return [head, ...body].map((r) => r.map(cell).join(';')).join('\r\n')
}
