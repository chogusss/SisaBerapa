import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import { supabase } from './supabase'
import './style.css'

supabase.auth.onAuthStateChange((event) => {
  if (event === 'SIGNED_OUT') router.push('/login')
})

createApp(App).use(router).mount('#app')
