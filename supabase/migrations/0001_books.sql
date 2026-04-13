create table public.books (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  shelf text not null check (shelf in ('read','tbr')),
  position integer not null default 0,
  google_books_id text not null,
  title text not null,
  author text not null,
  cover_url text,
  description text,
  rating numeric check (rating is null or (rating >= 0 and rating <= 5 and (rating * 2) = floor(rating * 2))),
  review text,
  started_at date,
  finished_at date,
  created_at timestamptz not null default now()
);

create index books_user_shelf_position on public.books (user_id, shelf, position);

alter table public.books enable row level security;

create policy "users read own books" on public.books
  for select using (auth.uid() = user_id);

create policy "users insert own books" on public.books
  for insert with check (auth.uid() = user_id);

create policy "users update own books" on public.books
  for update using (auth.uid() = user_id);

create policy "users delete own books" on public.books
  for delete using (auth.uid() = user_id);
