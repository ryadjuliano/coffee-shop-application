import type { SupabaseClient } from "@supabase/supabase-js";

export type Role = "admin" | "kasir";

export type CurrentProfile = {
  id: string;
  email: string;
  fullName: string;
  role: Role;
};

export const ROLE_LABEL: Record<Role, string> = { admin: "Admin", kasir: "Kasir" };

/**
 * Profil akun yang sedang login (null jika belum login, profil tidak ada,
 * atau akun dinonaktifkan). Dipakai untuk pengecekan hak akses di server.
 */
export async function getCurrentProfile(
  supabase: SupabaseClient,
): Promise<CurrentProfile | null> {
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth) return null;

  const { data } = await supabase
    .from("profiles")
    .select("id, email, full_name, role, is_active")
    .eq("id", auth.claims.sub)
    .maybeSingle();

  if (!data || !data.is_active) return null;
  return {
    id: data.id,
    email: data.email,
    fullName: data.full_name,
    role: data.role,
  };
}
