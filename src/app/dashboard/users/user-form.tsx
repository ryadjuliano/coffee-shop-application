"use client";

import { useActionState } from "react";
import { createUser, type CreateUserState } from "./actions";

const input =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-100";

export function UserForm() {
  const [state, action, pending] = useActionState<CreateUserState, FormData>(createUser, {});

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="font-semibold">Tambah user</h2>
      <p className="mt-1 text-sm text-slate-500">
        Akun langsung aktif, tanpa konfirmasi email.
      </p>

      {/* key: form dikosongkan setelah sukses, dipertahankan saat error */}
      <form
        key={state.ok ? `ok-${state.message}` : "form"}
        action={action}
        className="mt-5 space-y-4"
      >
        <label className="block space-y-1">
          <span className="text-sm font-medium text-slate-700">Nama</span>
          <input
            name="full_name"
            required
            defaultValue={state.values?.fullName}
            className={input}
          />
        </label>
        <label className="block space-y-1">
          <span className="text-sm font-medium text-slate-700">Email</span>
          <input
            name="email"
            type="email"
            required
            autoComplete="off"
            defaultValue={state.values?.email}
            className={input}
          />
        </label>
        <label className="block space-y-1">
          <span className="text-sm font-medium text-slate-700">Password</span>
          <input
            name="password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            className={input}
          />
          <span className="text-xs text-slate-500">Minimal 8 karakter.</span>
        </label>
        <label className="block space-y-1">
          <span className="text-sm font-medium text-slate-700">Role</span>
          <select name="role" defaultValue={state.values?.role ?? "kasir"} className={input}>
            <option value="kasir">Kasir — membuat &amp; melihat transaksi</option>
            <option value="admin">Admin — akses penuh, termasuk kelola user</option>
          </select>
        </label>

        {state.error && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>
        )}
        {state.ok && (
          <p className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">
            {state.message}
          </p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-lg bg-amber-700 py-2 text-sm font-medium text-white hover:bg-amber-800 disabled:opacity-60"
        >
          {pending ? "Menyimpan..." : "Tambah user"}
        </button>
      </form>
    </div>
  );
}
