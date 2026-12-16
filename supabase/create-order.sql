-- =============================================================
-- FITUR KASIR: BUAT TRANSAKSI
-- Jalankan di Supabase Dashboard → SQL Editor SETELAH schema.sql.
--
-- Fungsi ini membuat 1 transaksi + item-itemnya dalam satu langkah
-- (atomik), dan menghitung harga/total dari tabel products di server,
-- jadi harga dari browser tidak pernah dipercaya.
-- security invoker: RLS tetap berlaku sebagai kasir yang sedang login.
--
-- p_items: [{ "product_id": 1, "qty": 2 }, ...]
-- p_payment: 'cash' | 'qris' | 'debit'
-- Mengembalikan id transaksi.
-- =============================================================

create or replace function public.create_order(p_payment text, p_items jsonb)
returns bigint
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_order_id bigint;
  v_total int;
  v_lines int;
  v_valid int;
  v_bad_qty boolean;
begin
  if not (select public.is_staff()) then
    raise exception 'Akun ini tidak punya akses kasir';
  end if;

  if p_items is null
     or jsonb_typeof(p_items) <> 'array'
     or jsonb_array_length(p_items) = 0 then
    raise exception 'Keranjang masih kosong';
  end if;

  -- Gabungkan baris produk yang sama, lalu cocokkan dengan menu aktif.
  with lines as (
    select (i->>'product_id')::int as product_id,
           sum((i->>'qty')::int)::int as qty
    from jsonb_array_elements(p_items) i
    group by 1
  )
  select count(*),
         count(p.id),
         coalesce(sum(l.qty * p.price), 0),
         coalesce(bool_or(l.qty < 1 or l.qty > 99), false)
    into v_lines, v_valid, v_total, v_bad_qty
  from lines l
  left join public.products p on p.id = l.product_id and p.is_active;

  if v_bad_qty then
    raise exception 'Jumlah item harus antara 1 dan 99';
  end if;

  if v_valid <> v_lines then
    raise exception 'Ada menu yang tidak tersedia, muat ulang halaman';
  end if;

  insert into public.orders (total, payment_method)
  values (v_total, p_payment)
  returning id into v_order_id;

  insert into public.order_items (order_id, product_id, qty, price)
  select v_order_id, l.product_id, l.qty, p.price
  from (
    select (i->>'product_id')::int as product_id,
           sum((i->>'qty')::int)::int as qty
    from jsonb_array_elements(p_items) i
    group by 1
  ) l
  join public.products p on p.id = l.product_id;

  return v_order_id;
end;
$$;

grant execute on function public.create_order(text, jsonb) to authenticated;
