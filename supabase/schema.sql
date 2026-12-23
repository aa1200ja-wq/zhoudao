-- Replace OWNER_EMAIL_HERE with the verified owner email when provisioning a new project.
create table public.zhoudao_records (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  collection text not null check (collection in ('projects','library','inbox','settings','portfolio','activity')),
  record_id text not null,
  payload jsonb not null default '{}'::jsonb check (jsonb_typeof(payload) = 'object'),
  deleted boolean not null default false,
  revision bigint not null default 1,
  updated_at timestamptz not null default now(),
  primary key (user_id, collection, record_id)
);
alter table public.zhoudao_records enable row level security;
revoke all on public.zhoudao_records from anon, authenticated;
grant select, insert, update on public.zhoudao_records to authenticated;
create policy "zhoudao_owner_select" on public.zhoudao_records for select to authenticated
using ((select auth.uid()) = user_id and (select auth.jwt()->>'email') = 'OWNER_EMAIL_HERE');
create policy "zhoudao_owner_insert" on public.zhoudao_records for insert to authenticated
with check ((select auth.uid()) = user_id and (select auth.jwt()->>'email') = 'OWNER_EMAIL_HERE');
create policy "zhoudao_owner_update" on public.zhoudao_records for update to authenticated
using ((select auth.uid()) = user_id and (select auth.jwt()->>'email') = 'OWNER_EMAIL_HERE')
with check ((select auth.uid()) = user_id and (select auth.jwt()->>'email') = 'OWNER_EMAIL_HERE');
create function public.zhoudao_revision() returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  new.revision := old.revision + 1;
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function public.zhoudao_revision() from public;
create trigger zhoudao_record_revision before update on public.zhoudao_records
for each row execute function public.zhoudao_revision();
insert into storage.buckets (id, name, public, file_size_limit)
values ('zhoudao-media','zhoudao-media',false,20971520);
create policy "zhoudao_media_select" on storage.objects for select to authenticated
using (bucket_id = 'zhoudao-media' and (storage.foldername(name))[1] = (select auth.uid())::text and (select auth.jwt()->>'email') = 'OWNER_EMAIL_HERE');
create policy "zhoudao_media_insert" on storage.objects for insert to authenticated
with check (bucket_id = 'zhoudao-media' and (storage.foldername(name))[1] = (select auth.uid())::text and (select auth.jwt()->>'email') = 'OWNER_EMAIL_HERE');
create policy "zhoudao_media_update" on storage.objects for update to authenticated
using (bucket_id = 'zhoudao-media' and (storage.foldername(name))[1] = (select auth.uid())::text and (select auth.jwt()->>'email') = 'OWNER_EMAIL_HERE')
with check (bucket_id = 'zhoudao-media' and (storage.foldername(name))[1] = (select auth.uid())::text and (select auth.jwt()->>'email') = 'OWNER_EMAIL_HERE');

create function public.zhoudao_can_sync() returns boolean language sql stable security invoker set search_path = '' as $$
  select auth.uid() is not null and coalesce(auth.jwt()->>'email' = 'OWNER_EMAIL_HERE', false)
$$;
revoke all on function public.zhoudao_can_sync() from public;
grant execute on function public.zhoudao_can_sync() to authenticated;
