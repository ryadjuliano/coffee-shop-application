import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { logout } from "@/app/login/actions";
import { ROLE_LABEL, getCurrentProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PasswordForm, ProfileForm } from "./profile-forms";

export const metadata: Metadata = { title: "Pengaturan Profil · Coffee Shop Application" };

export default function ProfilePage() {
  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-2xl font-semibold">Pengaturan Profil</h1>
      <p className="mt-1 text-slate-500">Ubah nama dan password akun Anda.</p>
      <Suspense fallback={<div className="mt-6 h-96 animate-pulse rounded-2xl bg-slate-100" />}>
        <Content />
      </Suspense>
    </div>
  );
}

async function Content() {
  await connection();
  const supabase = await createClient();
  const me = await getCurrentProfile(supabase);
  if (!me) redirect("/login");

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-2">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-5 font-semibold">Data akun</h2>
        <ProfileForm fullName={me.fullName} email={me.email} roleLabel={ROLE_LABEL[me.role]} />
      </section>

      <div className="space-y-6">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-5 font-semibold">Ganti password</h2>
          <PasswordForm />
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="font-semibold">Keluar</h2>
          <p className="mt-1 text-sm text-slate-500">Akhiri sesi di perangkat ini.</p>
          <form action={logout} className="mt-4">
            <button className="rounded-lg border border-red-200 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50">
              Keluar
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
