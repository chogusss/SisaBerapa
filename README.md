# SisaBerapa (Vue 3 + Supabase)

## Cara menjalankan
Butuh Node.js 18 atau lebih baru.

1. Buat proyek di supabase.com.
2. SQL Editor: tempel seluruh isi `supabase/schema.sql`, lalu Run. (`test_lokal.sql` jangan dijalankan di Supabase.)
3. Authentication > Users > Add user: buat email dan kata sandi Anda (centang auto confirm).
4. Authentication: matikan pendaftaran pengguna baru (Allow new users to sign up).
5. Salin `.env.example` menjadi `.env`, isi Project URL dan anon/publishable key.
   Jangan pernah memakai `service_role` / secret key di aplikasi ini.
6. `npm install`, lalu `npm run dev`.

Uji logika: `npm test`. Uji UI: `npm run test:ui` (memerlukan Google Chrome; pengujian memakai mock API dan tidak menyentuh Supabase asli). Panduan desain tersedia di `DESIGN.md`.

Rilis: `npm run build`, unggah folder `dist/` ke hosting statis ber-HTTPS
(Netlify, Vercel, atau Nginx). Variabel `.env` dibaca saat build.

## Penyesuaian dari PRD
- Laravel, MySQL, Blade diganti Vue 3 dan Supabase (PostgreSQL).
- Tabel `users` diganti Supabase Auth (hash kata sandi dan batas percobaan login ditangani Supabase).
- CSRF: sesi dikirim sebagai token di header, bukan cookie.
- Privasi: Row Level Security di database. Aturan sisa pembayaran juga dijaga di database.
- CSV memakai pemisah `;`.

## Yang perlu Anda urus
- **Cadangan:** jangan mengandalkan backup bawaan paket gratis. Jalankan `pg_dump` harian
  (connection string ada di dashboard), simpan di tempat lain, dan uji pemulihannya.
- Target muat di bawah 2 detik untuk 1.000 catatan belum diukur.
