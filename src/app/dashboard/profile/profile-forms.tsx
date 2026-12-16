"use client";

import { useActionState } from "react";
import { changePassword, updateProfile, type ProfileState } from "./actions";

const input =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-100";
const readonly = "w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500";

function Notice({ state }: { state: ProfileState }) {
  if (state.error) {
    return <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>;
  }
  if (state.ok) {
    return <p className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">{state.message}</p>;
  }
  return null;
}

function Submit({ pending, children }: { pending: boolean; children: React.ReactNode }) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="rounded-lg bg-amber-700 px-4 py-2 text-sm font-medium text-white hover:bg-amber-800 disabled:opacity-60"
    >
      {pending ? "Menyimpan..." : children}
    </button>
  );
}

export function ProfileForm({
  fullName,
  email,
  roleLabel,
}: {
  fullName: string;
  email: string;
  roleLabel: string;
}) {
  const [state, action, pending] = useActionState<ProfileState, FormData>(updateProfile, {});

  return (
    <form action={action} className="space-y-4">
      <label className="block space-y-1">
        <span className="text-sm font-medium text-slate-700">Nama</span>
        <input name="full_name" required maxLength={80} defaultValue={fullName} className={input} />
      </label>
      <label className="block space-y-1">
        <span className="text-sm font-medium text-slate-700">Email</span>
        <input value={email} readOnly className={readonly} />
      </label>
      <label className="block space-y-1">
        <span className="text-sm font-medium text-slate-700">Role</span>
        <input value={roleLabel} readOnly className={readonly} />
        <span className="text-xs text-slate-500">Email dan role hanya bisa diubah oleh admin.</span>
      </label>
      <Notice state={state} />
      <Submit pending={pending}>Simpan profil</Submit>
    </form>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState<ProfileState, FormData>(changePassword, {});

  return (
    // key: kolom password dikosongkan setelah berhasil
    <form key={state.ok ? "done" : "form"} action={action} className="space-y-4">
      <label className="block space-y-1">
        <span className="text-sm font-medium text-slate-700">Password lama</span>
        <input
          name="current_password"
          type="password"
          required
          autoComplete="current-password"
          className={input}
        />
      </label>
      <label className="block space-y-1">
        <span className="text-sm font-medium text-slate-700">Password baru</span>
        <input
          name="new_password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          className={input}
        />
        <span className="text-xs text-slate-500">Minimal 8 karakter.</span>
      </label>
      <label className="block space-y-1">
        <span className="text-sm font-medium text-slate-700">Ulangi password baru</span>
        <input
          name="confirm_password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          className={input}
        />
      </label>
      <Notice state={state} />
      <Submit pending={pending}>Ganti password</Submit>
    </form>
  );
}
