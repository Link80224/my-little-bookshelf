create table public.user_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  coins integer not null default 0 check (coins >= 0),
  wood_color text not null default 'oak',
  shelf_style text not null default 'classic',
  hide_decorations boolean not null default false,
  last_login_bonus_date date,
  created_at timestamptz not null default now()
);

alter table public.user_profiles enable row level security;

create policy "users read own profile" on public.user_profiles
  for select using (auth.uid() = user_id);
create policy "users insert own profile" on public.user_profiles
  for insert with check (auth.uid() = user_id);
create policy "users update own profile" on public.user_profiles
  for update using (auth.uid() = user_id);

create table public.user_inventory (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  item_id text not null,
  acquired_at timestamptz not null default now(),
  placed_on_shelf text check (placed_on_shelf in ('read','tbr')),
  placed_position text,
  unique (user_id, item_id)
);

create index user_inventory_user on public.user_inventory (user_id);

alter table public.user_inventory enable row level security;

create policy "users read own inventory" on public.user_inventory
  for select using (auth.uid() = user_id);
create policy "users insert own inventory" on public.user_inventory
  for insert with check (auth.uid() = user_id);
create policy "users update own inventory" on public.user_inventory
  for update using (auth.uid() = user_id);
create policy "users delete own inventory" on public.user_inventory
  for delete using (auth.uid() = user_id);

create table public.coin_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  delta integer not null,
  reason text not null,
  related_book_id uuid references public.books(id) on delete set null,
  created_at timestamptz not null default now()
);

create index coin_transactions_user_reason
  on public.coin_transactions (user_id, reason, related_book_id);

alter table public.coin_transactions enable row level security;

create policy "users read own transactions" on public.coin_transactions
  for select using (auth.uid() = user_id);
create policy "users insert own transactions" on public.coin_transactions
  for insert with check (auth.uid() = user_id);

create or replace function public.increment_user_coins(
  p_user_id uuid,
  p_amount integer
) returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.user_profiles
  set coins = coins + p_amount
  where user_id = p_user_id;
end;
$$;

revoke all on function public.increment_user_coins(uuid, integer) from public;
grant execute on function public.increment_user_coins(uuid, integer) to authenticated;
