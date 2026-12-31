-- Run this first, in Supabase > SQL Editor.
create table public.docs (
  collection text not null check (collection in ('site','labels','products','orders')),
  id text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (collection, id)
);
create table public.admins (user_id uuid primary key references auth.users on delete cascade);

create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.admins where user_id = (select auth.uid())) $$;

alter table public.docs enable row level security;
alter table public.admins enable row level security;
grant select on public.docs to anon, authenticated;
grant insert, update, delete on public.docs to authenticated;
grant select on public.admins to authenticated;
grant all on public.docs to service_role;

create policy "anyone reads the shop" on public.docs for select using (collection <> 'orders' or (select public.is_admin()));
create policy "admins add" on public.docs for insert to authenticated with check ((select public.is_admin()));
create policy "admins change" on public.docs for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admins delete" on public.docs for delete to authenticated using ((select public.is_admin()));
create policy "see own admin row" on public.admins for select to authenticated using (user_id = (select auth.uid()));

-- Called by the Paystack webhook. Checks the amount, marks the order paid once, takes stock once.
create or replace function public.mark_paid(order_id text, paid numeric, paid_currency text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare o jsonb; i jsonb;
begin
  select data->'list'->order_id into o from public.docs where collection = 'orders' and id = order_id for update;
  if o is null or o->>'status' not in ('New','Confirmed') then return false; end if;
  if (o->>'total')::numeric * 100 <> paid or o->>'currency' <> paid_currency then return false; end if;
  if coalesce((o->>'stocked')::boolean, false) = false then
    for i in select * from jsonb_array_elements(o->'items') loop
      update public.docs set data = jsonb_set(data, '{stock}', to_jsonb(greatest(0, (data->>'stock')::int - (i->>'q')::int)))
      where collection = 'products' and id = i->>'id';
    end loop;
  end if;
  update public.docs set data = jsonb_set(data, array['list', order_id], o || '{"status":"Paid","stocked":true}'::jsonb), updated_at = now()
  where collection = 'orders' and id = order_id;
  return true;
end $$;
revoke execute on function public.mark_paid(text, numeric, text) from public, anon, authenticated;
grant execute on function public.mark_paid(text, numeric, text) to service_role;

alter publication supabase_realtime add table public.docs;

insert into storage.buckets (id, name, public) values ('media', 'media', true);
create policy "admins upload" on storage.objects for insert to authenticated with check (bucket_id = 'media' and (select public.is_admin()));
create policy "admins remove" on storage.objects for delete to authenticated using (bucket_id = 'media' and (select public.is_admin()));
