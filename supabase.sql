create table public.profiles (id uuid primary key references auth.users on delete cascade, data jsonb not null);
alter table public.profiles enable row level security;
grant select,insert,update on public.profiles to authenticated;
create policy own_profile on public.profiles for all to authenticated using ((select auth.uid())=id) with check ((select auth.uid())=id);
