import { createRouter, createWebHashHistory } from 'vue-router'
import { supabase } from './supabase'
import Login from './views/Login.vue'
import Dashboard from './views/Dashboard.vue'
import Debts from './views/Debts.vue'
import DebtDetail from './views/DebtDetail.vue'
import Contacts from './views/Contacts.vue'
import ContactDetail from './views/ContactDetail.vue'

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/login', component: Login },
    { path: '/', component: Dashboard },
    { path: '/catatan', component: Debts },
    { path: '/catatan/:id', component: DebtDetail, props: true },
    { path: '/kontak', component: Contacts },
    { path: '/kontak/:id', component: ContactDetail, props: true },
    { path: '/:x(.*)*', redirect: '/' },
  ],
})

router.beforeEach(async (to) => {
  const { data } = await supabase.auth.getSession()
  if (!data.session && to.path !== '/login') return '/login'
  if (data.session && to.path === '/login') return '/'
})

export default router
