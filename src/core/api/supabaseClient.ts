import { createClient } from "@supabase/supabase-js";
import { env } from "@/config/env";

if (!env.supabaseUrl || !env.supabaseAnonKey) {
  throw new Error(
    "[supabaseClient.ts] VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY is not defined."
  );
}

export const supabase = createClient(env.supabaseUrl, env.supabaseAnonKey);
