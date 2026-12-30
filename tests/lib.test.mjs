import test from 'node:test'
import assert from 'node:assert/strict'
import { status, isLate, filterDebts, totalRemaining, toCsv, parseNominal, addDays } from '../src/lib.js'

const d = { type: 'hutang', contact_name: 'Budi', debt_date: '2026-01-10', due_date: '2026-02-01', amount: 100, paid: 0, remaining: 100 }

test('status dan terlambat', () => {
  assert.equal(status(d), 'Belum lunas')
  assert.equal(status({ ...d, paid: 40, remaining: 60 }), 'Sebagian')
  assert.equal(status({ ...d, paid: 100, remaining: 0 }), 'Lunas')
  assert.equal(isLate(d, '2026-02-01'), false)
  assert.equal(isLate(d, '2026-02-02'), true)
  assert.equal(isLate({ ...d, remaining: 0 }, '2026-03-01'), false)
})
test('filter, total, csv, nominal, tanggal', () => {
  assert.equal(filterDebts([d], { type: 'hutang', q: 'bud', from: '2026-01-10', to: '2026-01-10' }).length, 1)
  assert.equal(filterDebts([d], { type: 'piutang' }).length, 0)
  assert.equal(totalRemaining([d, d], 'hutang'), 200)
  assert.match(toCsv([{ ...d, contact_name: '=1+1', description: 'a"b' }]), /"'=1\+1".*"a""b"/)
  assert.equal(parseNominal('Rp 1.500.000'), 1500000)
  assert.equal(addDays(7, new Date(2026, 11, 30)), '2027-01-06')
})
