import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { OrderForm, type MenuItem } from "./order-form";

export const metadata: Metadata = { title: "Buat Transaksi · Coffee Shop Application" };

export default function NewTransactionPage() {
  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-2xl font-semibold">Buat Transaksi</h1>
      <p className="mt-1 text-slate-500">Pilih menu, atur jumlah, lalu terima pembayaran.</p>
      <Suspense fallback={<div className="mt-6 h-96 animate-pulse rounded-2xl bg-slate-100" />}>
        <Menu />
      </Suspense>
    </div>
  );
}

async function Menu() {
  await connection();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .select("id, name, category, price, emoji")
    .eq("is_active", true)
    .order("category")
    .order("name");

  if (error) {
    return (
      <p className="mt-6 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
        Gagal memuat menu. Muat ulang halaman.
      </p>
    );
  }

  return <OrderForm products={(data ?? []) as MenuItem[]} />;
}
