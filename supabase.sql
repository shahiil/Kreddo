create table public.profiles (
 id uuid primary key references auth.users on delete cascade,
 data jsonb not null check (jsonb_typeof(data)='object' and octet_length(data::text)<=262144)
);
alter table public.profiles enable row level security;
revoke all on public.profiles from anon,authenticated;
grant select,insert,update on public.profiles to authenticated;
create policy own_profile on public.profiles for all to authenticated using ((select auth.uid())=id) with check ((select auth.uid())=id);
create table public.sync_quota (hour_start timestamptz primary key, uses int not null);
alter table public.sync_quota enable row level security;
revoke all on public.sync_quota from anon,authenticated;
grant select,insert,update on public.sync_quota to service_role;
create function public.reserve_sync_slot() returns boolean language sql security invoker set search_path='' as $$
 with slot as (insert into public.sync_quota values(date_trunc('hour',now()),1)
 on conflict(hour_start) do update set uses=public.sync_quota.uses+1 where public.sync_quota.uses<60 returning uses)
 select exists(select from slot)
$$;
revoke all on function public.reserve_sync_slot() from public,anon,authenticated;
grant execute on function public.reserve_sync_slot() to service_role;
