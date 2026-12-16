import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { formatRupiah, formatTime, startOfTodayWIB, wibDayKey } from "@/lib/format";
import {
  PAYMENT_LABEL,
  fetchOrders,
  itemCount,
  itemSummary,
  type PaymentMethod,
} from "@/lib/orders";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Dashboard · Coffee Shop Application" };

const DAY = 24 * 60 * 60 * 1000;
const DAY_NAMES = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const PAYMENTS: PaymentMethod[] = ["qris", "cash", "debit"];

export default async function DashboardPage() {
  // Waktu sekarang hanya boleh dibaca saat request, bukan saat prerender.
  await connection();
  const supabase = await createClient();

  const todayStart = new Date(startOfTodayWIB()).getTime();
  const weekStart = new Date(todayStart - 6 * DAY).toISOString();

  const [today, week] = await Promise.all([
    fetchOrders(supabase, { since: new Date(todayStart).toISOString(), limit: 1000 }),
    supabase.from("orders").select("created_at, total").gte("created_at", weekStart).limit(1000),
  ]);

  const error = today.error ?? week.error?.message ?? null;
  const transactions = today.orders;

  const revenue = transactions.reduce((sum, t) => sum + t.total, 0);
  const itemsSold = transactions.reduce((sum, t) => sum + itemCount(t), 0);
  const average = transactions.length ? Math.round(revenue / transactions.length) : 0;

  const soldByProduct = new Map<string, number>();
  for (const t of transactions) {
    for (const i of t.items) {
      soldByProduct.set(i.name, (soldByProduct.get(i.name) ?? 0) + i.qty);
    }
  }
  const bestSellers = [...soldByProduct.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);

  const byPayment = PAYMENTS.map((p) => {
    const list = transactions.filter((t) => t.payment === p);
    return {
      payment: p,
      count: list.length,
      total: list.reduce((sum, t) => sum + t.total, 0),
    };
  });

  // 7 hari terakhir (WIB), hari ini paling akhir.
  const weekly = Array.from({ length: 7 }, (_, n) => {
    const dayStart = new Date(todayStart - (6 - n) * DAY).toISOString();
    const key = wibDayKey(dayStart);
    const label = DAY_NAMES[new Date(new Date(dayStart).getTime() + 7 * 60 * 60 * 1000).getUTCDay()];
    return { key, day: label, revenue: 0, orders: 0 };
  });
  for (const o of week.data ?? []) {
    const bucket = weekly.find((d) => d.key === wibDayKey(o.created_at));
    if (bucket) {
      bucket.revenue += o.total;
      bucket.orders += 1;
    }
  }
  const weekTotal = weekly.reduce((sum, d) => sum + d.revenue, 0);
  const weekMax = Math.max(1, ...weekly.map((d) => d.revenue));

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <p className="mt-1 text-slate-500">Ringkasan penjualan hari ini.</p>

      {error && (
        <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          Gagal memuat data transaksi: {error}
        </p>
      )}

      <section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Penjualan hari ini" value={formatRupiah(revenue)} />
        <Stat label="Transaksi" value={transactions.length} />
        <Stat label="Item terjual" value={itemsSold} />
        <Stat label="Rata-rata / transaksi" value={formatRupiah(average)} />
      </section>

      <h2 className="mt-10 text-lg font-semibold">Report</h2>
      <div className="mt-4 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="flex items-baseline justify-between">
            <h3 className="font-semibold">Penjualan 7 hari terakhir</h3>
            <span className="text-sm text-slate-500">Total {formatRupiah(weekTotal)}</span>
          </div>
          <div className="mt-6 flex h-48 items-end gap-2 border-b border-slate-200 sm:gap-4">
            {weekly.map((d, i) => {
              const isToday = i === weekly.length - 1;
              return (
                <div
                  key={d.key}
                  className="group relative flex h-full flex-1 items-end justify-center"
                >
                  <div
                    className={`w-full max-w-10 rounded-t ${
                      isToday ? "bg-amber-700" : "bg-amber-300 group-hover:bg-amber-400"
                    }`}
                    style={{ height: `${(d.revenue / weekMax) * 100}%`, minHeight: d.revenue ? 2 : 0 }}
                  />
                  <div className="pointer-events-none absolute -top-2 z-10 hidden -translate-y-full rounded-lg bg-slate-900 px-3 py-2 text-xs whitespace-nowrap text-white shadow group-hover:block">
                    <p className="font-medium">{d.day}</p>
                    <p>{formatRupiah(d.revenue)}</p>
                    <p className="text-slate-300">{d.orders} transaksi</p>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-2 flex gap-2 sm:gap-4">
            {weekly.map((d) => (
              <span key={d.key} className="flex-1 text-center text-xs text-slate-500">
                {d.day}
              </span>
            ))}
          </div>
        </Card>

        <Card>
          <h3 className="font-semibold">Metode pembayaran</h3>
          <ul className="mt-4 space-y-4">
            {byPayment.map((p) => (
              <li key={p.payment} className="text-sm">
                <div className="flex justify-between">
                  <span>{PAYMENT_LABEL[p.payment]}</span>
                  <span className="text-slate-500">
                    {p.count} trx · {formatRupiah(p.total)}
                  </span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-amber-600"
                    style={{ width: `${revenue ? (p.total / revenue) * 100 : 0}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>

          <h3 className="mt-8 font-semibold">Produk terlaris</h3>
          {bestSellers.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">Belum ada penjualan hari ini.</p>
          ) : (
            <ol className="mt-3 space-y-2 text-sm">
              {bestSellers.map(([name, qty], i) => (
                <li key={name} className="flex gap-3">
                  <span className="w-4 text-slate-400">{i + 1}</span>
                  <span className="flex-1">{name}</span>
                  <span className="font-medium">{qty}</span>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>

      <div className="mt-10 flex items-baseline justify-between">
        <h2 className="text-lg font-semibold">Transaksi hari ini</h2>
        <Link href="/dashboard/transaksi" className="text-sm font-medium text-amber-700 hover:underline">
          Lihat semua
        </Link>
      </div>
      <Card className="mt-4 overflow-x-auto p-0">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="border-b border-slate-200 text-left text-slate-500">
            <tr>
              <th className="px-5 py-3 font-medium">No.</th>
              <th className="px-5 py-3 font-medium">Jam</th>
              <th className="px-5 py-3 font-medium">Item</th>
              <th className="px-5 py-3 font-medium">Kasir</th>
              <th className="px-5 py-3 font-medium">Bayar</th>
              <th className="px-5 py-3 text-right font-medium">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {transactions.slice(0, 10).map((t) => (
              <tr key={t.id}>
                <td className="px-5 py-3 font-mono text-xs">#{t.id}</td>
                <td className="px-5 py-3 text-slate-500">{formatTime(t.createdAt)}</td>
                <td className="px-5 py-3">{itemSummary(t)}</td>
                <td className="px-5 py-3">{t.cashier}</td>
                <td className="px-5 py-3">
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs">
                    {PAYMENT_LABEL[t.payment]}
                  </span>
                </td>
                <td className="px-5 py-3 text-right font-medium">{formatRupiah(t.total)}</td>
              </tr>
            ))}
            {transactions.length === 0 && (
              <tr>
                <td colSpan={6} className="px-5 py-8 text-center text-slate-500">
                  Belum ada transaksi hari ini.{" "}
                  <Link href="/dashboard/transaksi/new" className="font-medium text-amber-700 underline">
                    Buat transaksi
                  </Link>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <Card>
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
    </Card>
  );
}

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl border border-slate-200 bg-white p-5 shadow-sm ${className}`}>
      {children}
    </div>
  );
}
