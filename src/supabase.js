import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY)

// Lempar error agar ditangani satu tempat
export async function run(query) {
  const { data, error } = await query
  if (error) throw new Error(error.message)
  return data
}

// Supabase membatasi baris per permintaan (default 1000), jadi ambil bertahap
export async function fetchAll(build) {
  const size = 500
  const all = []
  for (let from = 0; ; from += size) {
    const rows = await run(build().range(from, from + size - 1))
    all.push(...rows)
    if (rows.length < size) return all
  }
}

export const getDebts = () =>
  fetchAll(() => supabase.from('debt_summary').select('*').order('debt_date', { ascending: false }).order('id'))

export const getContacts = () =>
  fetchAll(() => supabase.from('contacts').select('*').order('name').order('id'))
