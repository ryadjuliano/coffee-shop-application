"use client";

import { useMemo, useState, useTransition } from "react";
import { formatRupiah } from "@/lib/format";
import { createOrder, type PaymentMethod } from "./actions";

export type MenuItem = {
  id: number;
  name: string;
  category: string;
  price: number;
  emoji: string;
};

type Receipt = { orderId: number; total: number; payment: PaymentMethod; change: number | null };

const PAYMENTS: { value: PaymentMethod; label: string }[] = [
  { value: "cash", label: "Tunai" },
  { value: "qris", label: "QRIS" },
  { value: "debit", label: "Debit" },
];

const input =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-100";

export function OrderForm({ products }: { products: MenuItem[] }) {
  const [cart, setCart] = useState<Record<number, number>>({});
  const [filter, setFilter] = useState("Semua");
  const [payment, setPayment] = useState<PaymentMethod>("cash");
  const [cashPaid, setCashPaid] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [pending, startTransition] = useTransition();

  const categories = useMemo(
    () => ["Semua", ...new Set(products.map((p) => p.category))],
    [products],
  );
  const shown = filter === "Semua" ? products : products.filter((p) => p.category === filter);

  const lines = products
    .filter((p) => cart[p.id])
    .map((p) => ({ ...p, qty: cart[p.id] }));
  const total = lines.reduce((sum, l) => sum + l.qty * l.price, 0);
  const itemCount = lines.reduce((sum, l) => sum + l.qty, 0);

  const paid = Number(cashPaid) || 0;
  const change = paid - total;
  const cashShort = payment === "cash" && cashPaid !== "" && change < 0;

  const setQty = (id: number, qty: number) =>
    setCart((prev) => {
      const next = { ...prev };
      if (qty <= 0) delete next[id];
      else next[id] = Math.min(qty, 99);
      return next;
    });

  const reset = () => {
    setCart({});
    setCashPaid("");
    setPayment("cash");
    setError(null);
    setReceipt(null);
  };

  const submit = () => {
    setError(null);
    if (lines.length === 0) return setError("Pilih minimal satu menu.");
    if (payment === "cash" && cashPaid !== "" && change < 0) {
      return setError("Uang diterima kurang dari total.");
    }
    startTransition(async () => {
      const res = await createOrder(
        lines.map((l) => ({ productId: l.id, qty: l.qty })),
        payment,
      );
      if (!res.ok) return setError(res.error);
      setReceipt({
        orderId: res.orderId,
        total,
        payment,
        change: payment === "cash" && cashPaid !== "" ? change : null,
      });
    });
  };

  if (receipt) {
    return (
      <div className="mt-6 max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
        <div className="text-4xl">✅</div>
        <h2 className="mt-2 text-lg font-semibold">Transaksi berhasil</h2>
        <p className="text-sm text-slate-500">No. #{receipt.orderId}</p>
        <p className="mt-4 text-3xl font-semibold">{formatRupiah(receipt.total)}</p>
        <p className="mt-1 text-sm text-slate-500">
          {PAYMENTS.find((p) => p.value === receipt.payment)?.label}
        </p>
        {receipt.change !== null && (
          <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
            Kembalian <strong>{formatRupiah(receipt.change)}</strong>
          </p>
        )}
        <button
          onClick={reset}
          className="mt-6 w-full rounded-lg bg-amber-700 py-2 text-sm font-medium text-white hover:bg-amber-800"
        >
          Transaksi baru
        </button>
      </div>
    );
  }

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-3">
      <section className="lg:col-span-2">
        <div className="flex flex-wrap gap-1">
          {categories.map((c) => (
            <button
              key={c}
              onClick={() => setFilter(c)}
              className={`rounded-full px-3 py-1 text-xs font-medium ${
                filter === c
                  ? "bg-amber-700 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        {products.length === 0 ? (
          <p className="mt-4 rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-500">
            Belum ada menu aktif di database.
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {shown.map((p) => {
              const qty = cart[p.id] ?? 0;
              return (
                <button
                  key={p.id}
                  onClick={() => setQty(p.id, qty + 1)}
                  className={`relative rounded-2xl border bg-white p-4 text-left shadow-sm transition hover:border-amber-500 ${
                    qty ? "border-amber-600 ring-2 ring-amber-100" : "border-slate-200"
                  }`}
                >
                  {qty > 0 && (
                    <span className="absolute top-2 right-2 rounded-full bg-amber-700 px-2 py-0.5 text-xs font-medium text-white">
                      {qty}
                    </span>
                  )}
                  <div className="text-2xl">{p.emoji}</div>
                  <p className="mt-2 text-sm font-medium">{p.name}</p>
                  <p className="text-sm text-slate-500">{formatRupiah(p.price)}</p>
                </button>
              );
            })}
          </div>
        )}
      </section>

      <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:sticky lg:top-6">
        <div className="flex items-baseline justify-between">
          <h2 className="font-semibold">Pesanan</h2>
          {lines.length > 0 && (
            <button onClick={() => setCart({})} className="text-xs text-red-600 hover:underline">
              Kosongkan
            </button>
          )}
        </div>

        {lines.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">Belum ada item. Klik menu untuk menambah.</p>
        ) : (
          <ul className="mt-4 divide-y divide-slate-100">
            {lines.map((l) => (
              <li key={l.id} className="flex items-center gap-3 py-2 text-sm">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{l.name}</p>
                  <p className="text-xs text-slate-500">{formatRupiah(l.price)}</p>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    aria-label={`Kurangi ${l.name}`}
                    onClick={() => setQty(l.id, l.qty - 1)}
                    className="h-7 w-7 rounded-lg border border-slate-300 hover:bg-slate-50"
                  >
                    −
                  </button>
                  <span className="w-6 text-center">{l.qty}</span>
                  <button
                    aria-label={`Tambah ${l.name}`}
                    onClick={() => setQty(l.id, l.qty + 1)}
                    className="h-7 w-7 rounded-lg border border-slate-300 hover:bg-slate-50"
                  >
                    +
                  </button>
                </div>
                <span className="w-24 text-right font-medium">{formatRupiah(l.qty * l.price)}</span>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-4 flex justify-between border-t border-slate-200 pt-4">
          <span className="text-slate-500">Total ({itemCount} item)</span>
          <span className="text-xl font-semibold">{formatRupiah(total)}</span>
        </div>

        <p className="mt-5 text-sm font-medium text-slate-700">Metode pembayaran</p>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {PAYMENTS.map((p) => (
            <button
              key={p.value}
              onClick={() => setPayment(p.value)}
              className={`rounded-lg border py-2 text-sm font-medium ${
                payment === p.value
                  ? "border-amber-700 bg-amber-50 text-amber-900"
                  : "border-slate-300 text-slate-600 hover:bg-slate-50"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {payment === "cash" && (
          <label className="mt-4 block space-y-1">
            <span className="text-sm font-medium text-slate-700">Uang diterima (opsional)</span>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              step={1000}
              value={cashPaid}
              onChange={(e) => setCashPaid(e.target.value)}
              className={input}
              placeholder="0"
            />
            {cashPaid !== "" && total > 0 && (
              <span className={`block text-sm ${cashShort ? "text-red-600" : "text-slate-500"}`}>
                {cashShort
                  ? `Kurang ${formatRupiah(-change)}`
                  : `Kembalian ${formatRupiah(change)}`}
              </span>
            )}
          </label>
        )}

        {error && (
          <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
        )}

        <button
          onClick={submit}
          disabled={pending || lines.length === 0}
          className="mt-5 w-full rounded-lg bg-amber-700 py-2.5 text-sm font-medium text-white hover:bg-amber-800 disabled:opacity-60"
        >
          {pending ? "Menyimpan..." : `Bayar ${formatRupiah(total)}`}
        </button>
      </aside>
    </div>
  );
}
