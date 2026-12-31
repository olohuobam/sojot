-- Run this third. Adds the email list. Safe to run more than once.
create table if not exists public.subscribers (
  email text primary key check (email = lower(email) and length(email) <= 160),
  source text not null default 'footer' check (source in ('footer','checkout')),
  created_at timestamptz not null default now()
);
alter table public.subscribers enable row level security;
revoke all on public.subscribers from anon, authenticated;
grant select, delete on public.subscribers to authenticated;
grant select, insert on public.subscribers to service_role;
drop policy if exists "admins read subscribers" on public.subscribers;
create policy "admins read subscribers" on public.subscribers for select to authenticated using ((select public.is_admin()));
drop policy if exists "admins remove subscribers" on public.subscribers;
create policy "admins remove subscribers" on public.subscribers for delete to authenticated using ((select public.is_admin()));
