import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { formatDateTime, formatRupiah, startOfTodayWIB } from "@/lib/format";
import { PAYMENT_LABEL, fetchOrders, itemSummary } from "@/lib/orders";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "List Transaksi · Coffee Shop Application" };

const RANGES = [
  { key: "hari-ini", label: "Hari ini", days: 0 },
  { key: "7-hari", label: "7 hari", days: 6 },
  { key: "30-hari", label: "30 hari", days: 29 },
  { key: "semua", label: "Semua", days: null },
] as const;

const LIMIT = 200;

export default function TransactionsPage({ searchParams }: PageProps<"/dashboard/transaksi">) {
  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">List Transaksi</h1>
          <p className="mt-1 text-slate-500">Transaksi yang sudah berhasil disimpan.</p>
        </div>
        <Link
          href="/dashboard/transaksi/new"
          className="rounded-lg bg-amber-700 px-4 py-2 text-sm font-medium text-white hover:bg-amber-800"
        >
          + Buat Transaksi
        </Link>
      </div>
      <Suspense fallback={<div className="mt-6 h-96 animate-pulse rounded-2xl bg-slate-100" />}>
        <Transactions searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Transactions({
  searchParams,
}: {
  searchParams: PageProps<"/dashboard/transaksi">["searchParams"];
}) {
  const param = (await searchParams).range;
  const range = RANGES.find((r) => r.key === param) ?? RANGES[0];

  // Waktu sekarang hanya boleh dibaca saat request, bukan saat prerender.
  await connection();
  const supabase = await createClient();
  const since =
    range.days === null
      ? undefined
      : new Date(
          new Date(startOfTodayWIB()).getTime() - range.days * 24 * 60 * 60 * 1000,
        ).toISOString();
  const { orders, error } = await fetchOrders(supabase, { since, limit: LIMIT });

  const total = orders.reduce((sum, o) => sum + o.total, 0);

  return (
    <div className="mt-6 rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-5">
        <div>
          <h2 className="font-semibold">{orders.length} transaksi</h2>
          <p className="text-sm text-slate-500">Total {formatRupiah(total)}</p>
        </div>
        <div className="flex flex-wrap gap-1">
          {RANGES.map((r) => (
            <Link
              key={r.key}
              href={`/dashboard/transaksi?range=${r.key}`}
              className={`rounded-full px-3 py-1 text-xs font-medium ${
                r.key === range.key
                  ? "bg-amber-700 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {r.label}
            </Link>
          ))}
        </div>
      </div>

      {error ? (
        <p className="m-5 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          Gagal memuat transaksi: {error}
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="text-left text-slate-500">
              <tr>
                <th className="px-5 py-3 font-medium">No.</th>
                <th className="px-5 py-3 font-medium">Waktu</th>
                <th className="px-5 py-3 font-medium">Item</th>
                <th className="px-5 py-3 font-medium">Kasir</th>
                <th className="px-5 py-3 font-medium">Bayar</th>
                <th className="px-5 py-3 text-right font-medium">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {orders.map((o) => (
                <tr key={o.id}>
                  <td className="px-5 py-3 font-mono text-xs">#{o.id}</td>
                  <td className="px-5 py-3 whitespace-nowrap text-slate-500">
                    {formatDateTime(o.createdAt)}
                  </td>
                  <td className="px-5 py-3">{itemSummary(o)}</td>
                  <td className="px-5 py-3">{o.cashier}</td>
                  <td className="px-5 py-3">
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs">
                      {PAYMENT_LABEL[o.payment]}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right font-medium">{formatRupiah(o.total)}</td>
                </tr>
              ))}
              {orders.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-slate-500">
                    Belum ada transaksi pada periode ini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
      {orders.length === LIMIT && (
        <p className="border-t border-slate-200 px-5 py-3 text-xs text-slate-500">
          Menampilkan {LIMIT} transaksi terbaru. Pilih periode yang lebih pendek untuk melihat yang lain.
        </p>
      )}
    </div>
  );
}
