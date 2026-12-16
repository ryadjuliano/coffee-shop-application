"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { PaymentMethod } from "@/lib/orders";

export type { PaymentMethod };

export type CreateOrderResult =
  | { ok: true; orderId: number }
  | { ok: false; error: string };

const METHODS: PaymentMethod[] = ["cash", "qris", "debit"];

export async function createOrder(
  items: { productId: number; qty: number }[],
  payment: PaymentMethod,
): Promise<CreateOrderResult> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth) return { ok: false, error: "Sesi habis, silakan masuk lagi." };

  // Server Action bisa dipanggil langsung lewat POST: validasi ulang semua input.
  if (!METHODS.includes(payment)) {
    return { ok: false, error: "Metode pembayaran tidak valid." };
  }
  if (
    !Array.isArray(items) ||
    items.length === 0 ||
    items.length > 100 ||
    items.some(
      (i) =>
        !Number.isInteger(i.productId) ||
        !Number.isInteger(i.qty) ||
        i.qty < 1 ||
        i.qty > 99,
    )
  ) {
    return { ok: false, error: "Isi keranjang tidak valid." };
  }

  // Harga & total dihitung di database (lihat supabase/create-order.sql).
  const { data, error } = await supabase.rpc("create_order", {
    p_payment: payment,
    p_items: items.map((i) => ({ product_id: i.productId, qty: i.qty })),
  });

  if (error) {
    // P0001 = pesan dari `raise exception` di fungsi SQL, aman ditampilkan.
    if (error.code === "P0001") return { ok: false, error: error.message };
    if (error.code === "PGRST202") {
      return {
        ok: false,
        error: "Fungsi create_order belum ada. Jalankan supabase/create-order.sql.",
      };
    }
    return { ok: false, error: "Gagal menyimpan transaksi. Coba lagi." };
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/transaksi");
  return { ok: true, orderId: data as number };
}
