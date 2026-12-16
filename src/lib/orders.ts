import type { SupabaseClient } from "@supabase/supabase-js";

export type PaymentMethod = "cash" | "qris" | "debit";

export const PAYMENT_LABEL: Record<PaymentMethod, string> = {
  cash: "Tunai",
  qris: "QRIS",
  debit: "Debit",
};

export type OrderRow = {
  id: number;
  createdAt: string;
  total: number;
  payment: PaymentMethod;
  cashier: string;
  items: { name: string; qty: number; price: number }[];
};

type RawOrder = {
  id: number;
  total: number;
  payment_method: PaymentMethod;
  created_at: string;
  cashier_id: string | null;
  order_items: { qty: number; price: number; products: { name: string } | null }[];
};

export const itemCount = (o: OrderRow) => o.items.reduce((sum, i) => sum + i.qty, 0);

export const itemSummary = (o: OrderRow) =>
  o.items.map((i) => `${i.qty}× ${i.name}`).join(", ");

/** Transaksi terbaru lebih dulu, lengkap dengan item dan nama kasir. */
export async function fetchOrders(
  supabase: SupabaseClient,
  { since, limit }: { since?: string; limit: number },
): Promise<{ orders: OrderRow[]; error: string | null }> {
  let query = supabase
    .from("orders")
    .select(
      "id, total, payment_method, created_at, cashier_id, order_items(qty, price, products(name))",
    )
    .order("created_at", { ascending: false })
    .limit(limit);
  if (since) query = query.gte("created_at", since);

  const { data, error } = await query;
  if (error) return { orders: [], error: error.message };

  const rows = (data ?? []) as unknown as RawOrder[];

  // orders.cashier_id mengarah ke auth.users, jadi nama diambil dari profiles.
  const cashierIds = [
    ...new Set(rows.map((r) => r.cashier_id).filter((id): id is string => !!id)),
  ];
  const names = new Map<string, string>();
  if (cashierIds.length > 0) {
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, full_name, email")
      .in("id", cashierIds);
    for (const p of profiles ?? []) {
      names.set(p.id, p.full_name || String(p.email).split("@")[0]);
    }
  }

  return {
    error: null,
    orders: rows.map((r) => ({
      id: r.id,
      createdAt: r.created_at,
      total: r.total,
      payment: r.payment_method,
      cashier: (r.cashier_id && names.get(r.cashier_id)) || "—",
      items: r.order_items.map((i) => ({
        name: i.products?.name ?? "Menu dihapus",
        qty: i.qty,
        price: i.price,
      })),
    })),
  };
}
