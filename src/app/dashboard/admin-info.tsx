import Link from "next/link";
import { connection } from "next/server";
import { ROLE_LABEL, getCurrentProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function AdminInfo() {
  // getClaims() membaca waktu sekarang untuk cek masa berlaku token,
  // jadi harus dijalankan saat request, bukan saat prerender.
  await connection();
  const supabase = await createClient();
  const me = await getCurrentProfile(supabase);
  if (!me) return null;

  return (
    <Link
      href="/dashboard/profile"
      className="block rounded-lg px-1 py-1 hover:bg-slate-50"
      title="Pengaturan profil"
    >
      <p className="truncate text-sm font-medium">{me.fullName || me.email.split("@")[0]}</p>
      <p className="truncate text-xs text-slate-500">{me.email}</p>
      <span className="mt-1 inline-block rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
        {ROLE_LABEL[me.role]}
      </span>
    </Link>
  );
}
