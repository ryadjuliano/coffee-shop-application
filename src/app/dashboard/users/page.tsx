import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ROLE_LABEL, getCurrentProfile, type Role } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { UserForm } from "./user-form";

export const metadata: Metadata = { title: "Kelola User · Coffee Shop Application" };

export default function UsersPage() {
  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-2xl font-semibold">Kelola User</h1>
      <p className="mt-1 text-slate-500">Tambah akun admin atau kasir.</p>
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
  if (me?.role !== "admin") redirect("/dashboard");

  const { data, error } = await supabase
    .from("profiles")
    .select("id, email, full_name, role, is_active, created_at")
    .order("created_at", { ascending: true });

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-3">
      <div className="lg:col-span-1">
        <UserForm />
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-2">
        <div className="border-b border-slate-200 p-5">
          <h2 className="font-semibold">Daftar user ({data?.length ?? 0})</h2>
        </div>
        {error ? (
          <p className="m-5 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            Gagal memuat user: {error.message}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-sm">
              <thead className="text-left text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-medium">Nama</th>
                  <th className="px-5 py-3 font-medium">Email</th>
                  <th className="px-5 py-3 font-medium">Role</th>
                  <th className="px-5 py-3 font-medium">Dibuat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(data ?? []).map((u) => (
                  <tr key={u.id} className={u.is_active ? "" : "text-slate-400"}>
                    <td className="px-5 py-3 font-medium">
                      {u.full_name || "—"}
                      {u.id === me.id && (
                        <span className="ml-2 text-xs font-normal text-slate-400">(Anda)</span>
                      )}
                    </td>
                    <td className="px-5 py-3">{u.email}</td>
                    <td className="px-5 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                          u.role === "admin"
                            ? "bg-amber-100 text-amber-900"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {ROLE_LABEL[u.role as Role]}
                      </span>
                      {!u.is_active && <span className="ml-2 text-xs">nonaktif</span>}
                    </td>
                    <td className="px-5 py-3 whitespace-nowrap text-slate-500">
                      {formatDateTime(u.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
