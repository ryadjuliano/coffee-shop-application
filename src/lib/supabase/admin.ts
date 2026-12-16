import { createClient } from "@supabase/supabase-js";

/**
 * Client dengan service role key: MELEWATI RLS. Hanya boleh dipakai di server
 * (server action / route handler), dan hanya setelah memastikan pemanggilnya admin.
 * Jangan pernah beri awalan NEXT_PUBLIC_ pada key ini.
 */
export function createAdminClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) return null;

  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
