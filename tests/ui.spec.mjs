import { test, expect } from '@playwright/test'

const day = (offset = 0) => {
  const d = new Date(); d.setDate(d.getDate() + offset)
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
}
const user = { id: '00000000-0000-4000-8000-000000000001', aud: 'authenticated', role: 'authenticated', email: 'uji@example.com', app_metadata: { provider: 'email' }, user_metadata: {}, created_at: '2026-01-01T00:00:00Z' }
const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url')
const token = `${encode({alg:'HS256',typ:'JWT'})}.${encode({sub:user.id,role:'authenticated',aud:'authenticated',exp:Math.floor(Date.now()/1000)+3600})}.test-signature`

async function mockApi(page) {
  let contacts = [{ id:'c1', name:'Kontak Uji', phone:'0800000000', note:'Data simulasi' }]
  let debts = [{ id:'d1', contact_id:'c1', type:'hutang', amount:100000, debt_date:day(-3), due_date:day(-1), description:'Transaksi uji', deleted_at:null }, { id:'d2', contact_id:'c1', type:'piutang', amount:200000, debt_date:day(-2), due_date:day(2), description:'Piutang uji', deleted_at:null }]
  let payments = [{ id:'p1', debt_id:'d1', amount:25000, paid_at:day(-2), note:'Pembayaran simulasi' }]
  let seq=10
  await page.route('https://sisaberapa-test.supabase.co/**', async route => {
    const req=route.request(), url=new URL(req.url()), method=req.method()
    const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,PATCH,DELETE,OPTIONS','access-control-expose-headers':'content-range','content-type':'application/json'}
    const send=(data,status=200)=>route.fulfill({status,headers,body:JSON.stringify(data)})
    const empty=()=>route.fulfill({status:204,headers})
    if(method==='OPTIONS') return empty()
    if(url.pathname.endsWith('/auth/v1/token')) {
      const form=req.postDataJSON()
      if(form.password !== 'uji-password') return send({code:'invalid_credentials',msg:'Invalid login credentials'},400)
      return send({access_token:token,refresh_token:'mock-refresh',expires_in:3600,token_type:'bearer',user})
    }
    if(url.pathname.endsWith('/auth/v1/logout')) return empty()
    if(url.pathname.endsWith('/auth/v1/user')) return send(user)
    const table=url.pathname.split('/').pop(), id=url.searchParams.get('id')?.replace('eq.',''), contactId=url.searchParams.get('contact_id')?.replace('eq.',''), debtId=url.searchParams.get('debt_id')?.replace('eq.','')
    const body=method==='POST'||method==='PATCH'?req.postDataJSON():null
    const single=req.headers().accept?.includes('vnd.pgrst.object')
    const summary=()=>debts.filter(d=>!d.deleted_at).map(d=>{const paid=payments.filter(p=>p.debt_id===d.id).reduce((sum,p)=>sum+p.amount,0);return {...d,paid,remaining:d.amount-paid,contact_name:contacts.find(c=>c.id===d.contact_id)?.name||''}})
    if(method==='GET') {
      let result=table==='contacts'?contacts:table==='debt_summary'?summary():table==='payments'?payments.map(p=>({...p,debts:debts.find(d=>d.id===p.debt_id)})):[]
      if(id) result=result.filter(r=>r.id===id)
      if(contactId) result=result.filter(r=>r.contact_id===contactId)
      if(debtId) result=result.filter(r=>r.debt_id===debtId)
      const nested=url.searchParams.get('debts.contact_id')?.replace('eq.','')
      if(nested) result=result.filter(r=>r.debts?.contact_id===nested&&!r.debts?.deleted_at)
      return send(single?result[0]||null:result)
    }
    if(method==='POST') {
      const item={...body,id:`test-${++seq}`}
      if(table==='contacts') contacts.push(item)
      if(table==='debts') debts.push(item)
      if(table==='payments') payments.push(item)
      return send(single?item:[item],201)
    }
    if(method==='PATCH') {
      if(table==='contacts') contacts=contacts.map(c=>c.id===id?{...c,...body}:c)
      if(table==='debts') debts=debts.map(d=>d.id===id?{...d,...body}:d)
      return empty()
    }
    if(method==='DELETE'&&table==='payments') {payments=payments.filter(p=>p.id!==id);return empty()}
    return send({message:'Unexpected mock request'},400)
  })
}

async function login(page) {
  await mockApi(page)
  await page.goto('/')
  await page.getByLabel('Email').fill('uji@example.com')
  await page.getByLabel('Kata sandi').fill('uji-password')
  await page.getByRole('button',{name:'Masuk',exact:true}).click()
  await expect(page.getByRole('heading',{name:'Ringkasan'})).toBeVisible()
  await expect(page.locator('.balance-primary b')).toContainText('75.000')
}

test('authentication, theme, keyboard and navigation',async({page})=>{
  await mockApi(page)
  await page.goto('/')
  await expect(page.getByRole('heading',{name:'Masuk ke akun'})).toBeVisible()
  await page.getByLabel('Email').fill('uji@example.com')
  await page.getByLabel('Kata sandi').fill('salah')
  await page.getByRole('button',{name:'Masuk',exact:true}).click()
  await expect(page.getByRole('alert')).toContainText('Gagal masuk')
  await page.getByLabel('Kata sandi').fill('uji-password')
  await page.getByRole('button',{name:'Masuk',exact:true}).click()
  await expect(page.getByRole('heading',{name:'Ringkasan'})).toBeVisible()
  const firstTheme=await page.locator('html').getAttribute('data-theme')
  await page.getByRole('button',{name:/Aktifkan tema/}).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme',firstTheme==='dark'?'light':'dark')
  await page.reload()
  await expect(page.getByRole('heading',{name:'Ringkasan'})).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-theme',firstTheme==='dark'?'light':'dark')
  await page.getByRole('link',{name:'Catatan',exact:true}).click()
  await expect(page.getByRole('heading',{name:'Catatan',exact:true})).toBeVisible()
  await page.getByRole('link',{name:'Kontak',exact:true}).click()
  await expect(page.getByRole('heading',{name:'Kontak',exact:true})).toBeVisible()
  await page.getByRole('link',{name:'Ringkasan',exact:true}).click()
  await page.getByRole('link',{name:'Lewati ke konten'}).focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('main')).toBeFocused()
  await page.getByRole('button',{name:'Keluar',exact:true}).click()
  await expect(page.getByRole('heading',{name:'Masuk ke akun'})).toBeVisible()
})

test('ledger, filters, contacts and payment interactions',async({page})=>{
  await login(page)
  await page.getByRole('link',{name:'Semua catatan'}).click()
  await page.getByRole('button',{name:'Piutang',exact:true}).click()
  await expect(page.getByText(/Rp\s*200\.000/)).toBeVisible()
  await page.getByRole('button',{name:'Hutang',exact:true}).click()
  await page.getByLabel('Cari kontak').fill('tidak ada')
  await expect(page.getByText('Tidak ada catatan yang cocok dengan filter.')).toBeVisible()
  await page.getByRole('button',{name:'Hapus filter'}).click()
  await page.getByRole('combobox',{name:'Status',exact:true}).selectOption('Terlambat')
  await expect(page.getByText(/Rp\s*75\.000/)).toBeVisible()
  await page.getByRole('button',{name:'Hapus filter'}).click()
  const download=page.waitForEvent('download')
  await page.getByRole('button',{name:'Ekspor CSV'}).click()
  expect((await download).suggestedFilename()).toContain('hutang-')
  await page.getByRole('button',{name:'+ Tambah catatan',exact:true}).click()
  await expect(page.getByRole('heading',{name:'Tambah catatan baru'})).toBeVisible()
  await page.getByRole('button',{name:'Batal',exact:true}).click()
  await page.getByRole('link',{name:/Kontak Uji/}).first().click()
  await expect(page.getByRole('heading',{name:'Kontak Uji'})).toBeVisible()
  await page.getByRole('button',{name:'Lunasi semua'}).click()
  await expect(page.getByLabel('Nominal (Rp)')).toHaveValue('75000')
  await page.getByRole('button',{name:'Simpan pembayaran'}).click()
  await expect(page.getByText('Lunas',{exact:true})).toBeVisible()
  page.once('dialog',d=>d.accept())
  await page.getByRole('button',{name:'Hapus',exact:true}).last().click()
  await expect(page.getByRole('button',{name:'Simpan pembayaran'})).toBeVisible()
  await page.getByRole('button',{name:'Ubah catatan'}).click()
  await expect(page.getByRole('heading',{name:'Ubah catatan'})).toBeVisible()
  await page.getByRole('button',{name:'Batal',exact:true}).click()
  await page.getByRole('link',{name:'Lihat kontak'}).click()
  await expect(page.getByRole('heading',{name:'Kontak Uji'})).toBeVisible()
  await page.getByRole('link',{name:'Kembali ke kontak'}).click()
  await page.getByRole('button',{name:'Ubah',exact:true}).click()
  await expect(page.getByLabel('Nama',{exact:true})).toHaveValue('Kontak Uji')
  await page.getByRole('button',{name:'Batal',exact:true}).click()
  await page.getByLabel('Nama',{exact:true}).fill('Kontak Baru Uji')
  await page.getByRole('button',{name:'Tambah kontak',exact:true}).click()
  await expect(page.getByRole('link',{name:'Kontak Baru Uji',exact:true})).toBeVisible()
  await page.getByLabel('Cari kontak').fill('baru')
  await expect(page.getByRole('link',{name:'Kontak Uji',exact:true})).toHaveCount(0)
})

test('create edit delete debt and update contact',async({page})=>{
  await login(page)
  await page.getByRole('button',{name:'+ Tambah catatan',exact:true}).click()
  await page.getByRole('combobox',{name:'Kontak',exact:true}).selectOption('baru')
  await page.getByLabel('Nama kontak baru').fill('Kontak CRUD Uji')
  await page.getByRole('textbox',{name:/Nominal/}).fill('50000')
  await page.getByLabel('Keterangan (opsional)').fill('Catatan simulasi')
  await page.getByRole('button',{name:'Simpan catatan'}).click()
  await expect(page.getByRole('heading',{name:'Tambah catatan baru'})).toHaveCount(0)
  await page.getByRole('link',{name:'Catatan',exact:true}).click()
  await page.getByLabel('Dari tanggal').fill(day())
  await page.getByLabel('Sampai tanggal').fill(day())
  await expect(page.getByRole('link',{name:/Kontak CRUD Uji/})).toBeVisible()
  await page.getByRole('link',{name:/Kontak CRUD Uji/}).click()
  await page.getByRole('button',{name:'Ubah catatan'}).click()
  await page.getByRole('textbox',{name:/Nominal/}).fill('60000')
  await page.getByRole('button',{name:'Simpan catatan'}).click()
  await expect(page.locator('.detail-value')).toContainText('60.000')
  page.once('dialog',d=>d.accept())
  await page.getByRole('button',{name:'Hapus catatan'}).click()
  await expect(page.getByRole('heading',{name:'Catatan',exact:true})).toBeVisible()
  await expect(page.getByRole('link',{name:/Kontak CRUD Uji/})).toHaveCount(0)
  await page.getByRole('link',{name:'Kontak',exact:true}).click()
  await page.getByLabel('Cari kontak').fill('CRUD')
  await page.getByRole('button',{name:'Ubah',exact:true}).click()
  await page.getByLabel('Nama',{exact:true}).fill('Kontak Uji Diubah')
  await page.getByRole('button',{name:'Simpan perubahan',exact:true}).click()
  await page.getByLabel('Cari kontak').fill('Diubah')
  await expect(page.getByRole('link',{name:'Kontak Uji Diubah',exact:true})).toBeVisible()
})

test('responsive layout on phone, tablet and desktop',async({page})=>{
  await login(page)
  for(const width of [320,390,600,768,1024,1440]) {
    await page.setViewportSize({width,height:850})
    for(const destination of ['Catatan','Kontak','Ringkasan']) {
      await page.getByRole('link',{name:destination,exact:true}).click()
      await expect(page.getByRole('heading',{name:destination,exact:true})).toBeVisible()
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    }
  }
  await page.getByRole('button',{name:/Aktifkan tema/}).click()
  await page.setViewportSize({width:390,height:800})
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  await expect(page.getByRole('navigation',{name:'Navigasi utama'})).toBeVisible()
})
