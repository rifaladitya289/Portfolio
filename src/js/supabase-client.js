import { createClient } from "https://esm.sh/@supabase/supabase-js@2.120.0";

const SUPABASE_URL = "https://eregucmozhngbwjzsfej.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_XqsOXGFj6GuhC1jk_eyM8g_lrrJE2Y1";

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false
  }
});
