-- Everything a home must keep. Safe to run again: node scripts/migrate.mjs
-- What anyone said is not kept as history. Only the open card holds its own words, inside homes.state.
create table if not exists homes (
  code text primary key,
  state jsonb not null,
  rev integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- Rashi's private links. A replaced link stops working at once.
create table if not exists cook_links (
  token text primary key,
  home text not null,
  created_at timestamptz not null default now(),
  opened_at timestamptz,
  ended_at timestamptz
);
create unique index if not exists one_live_link on cook_links (home) where ended_at is null;
create table if not exists orders (
  home text not null,
  id text not null,
  total integer not null,
  placed_at timestamptz not null default now(),
  cancelled_at timestamptz,
  primary key (home, id)
);
create index if not exists orders_newest on orders (home, placed_at desc);
create table if not exists order_items (
  home text not null, order_id text not null, position smallint not null,
  product text not null, packs smallint not null check (packs between 1 and 10), price integer not null,
  primary key (home, order_id, product),
  foreign key (home, order_id) references orders (home, id) on delete cascade
);
-- What this home has taken from its simulated store today. The shelf is filled again every morning.
create table if not exists taken (
  home text not null, day date not null, product text not null, packs integer not null check (packs >= 0),
  primary key (home, day, product)
);

-- One trip for one order: the same id gives the same order, and stock can never go below zero.
-- items: [{"id","packs","price","stock"}]. Prices and stock come from the server's own catalogue.
create or replace function place_order(h text, order_id text, today date, items jsonb, sum integer) returns jsonb language plpgsql as $$
declare had orders; it record; now_left integer; short jsonb := '{}'; got orders;
begin
  perform pg_advisory_xact_lock(hashtext(h));
  select * into had from orders where home = h and id = order_id;
  if found then
    return jsonb_build_object('order', jsonb_build_object('total', had.total, 'placedAt', had.placed_at, 'lines',
      (select jsonb_agg(jsonb_build_object('productId', product, 'packs', packs, 'price', price) order by position) from order_items i where i.home = h and i.order_id = had.id)));
  end if;
  for it in select x->>'id' id, (x->>'packs')::int packs, (x->>'stock')::int stock from jsonb_array_elements(items) x loop
    select it.stock - coalesce((select packs from taken t where t.home = h and t.day = today and t.product = it.id), 0) into now_left;
    if now_left < it.packs then short := short || jsonb_build_object(it.id, greatest(now_left, 0)); end if;
  end loop;
  if short <> '{}' then return jsonb_build_object('short', short); end if;
  insert into orders (home, id, total) values (h, order_id, sum) returning * into got;
  insert into order_items select h, order_id, n, x->>'id', (x->>'packs')::int, (x->>'price')::int from jsonb_array_elements(items) with ordinality a(x, n);
  insert into taken select h, today, x->>'id', (x->>'packs')::int from jsonb_array_elements(items) x
    on conflict (home, day, product) do update set packs = taken.packs + excluded.packs;
  return jsonb_build_object('order', jsonb_build_object('total', got.total, 'placedAt', got.placed_at, 'lines', (select jsonb_agg(jsonb_build_object('productId', x->>'id', 'packs', (x->>'packs')::int, 'price', (x->>'price')::int)) from jsonb_array_elements(items) x)));
end $$;

-- Undo. Puts the packs back on the shelf, once.
create or replace function cancel_order(h text, order_id text) returns boolean language plpgsql as $$
declare d date;
begin
  perform pg_advisory_xact_lock(hashtext(h));
  update orders set cancelled_at = now() where home = h and id = order_id and cancelled_at is null returning (placed_at at time zone 'Asia/Kolkata')::date into d;
  if not found then return false; end if;
  update taken t set packs = greatest(t.packs - i.packs, 0) from order_items i where i.home = h and i.order_id = cancel_order.order_id and t.home = h and t.day = d and t.product = i.product;
  return true;
end $$;

-- The live app signs in as rasoda_app, which can only use these tables.
do $$ begin
  if exists (select from pg_roles where rolname = 'rasoda_app') then
    grant select, insert, update, delete on homes, cook_links, orders, order_items, taken to rasoda_app;
  end if;
end $$;
