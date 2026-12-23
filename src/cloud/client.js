import { createClient } from '@supabase/supabase-js'

export const cloud = createClient("https://euephkwqcrknkbqdfvwx.supabase.co", "sb_publishable_ZJUTozX63GEFy1t-aiLYGg_WUL0LvAZ", {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
})
