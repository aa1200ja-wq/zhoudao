-- Apply to the existing zhoudao project only. Preserve all RLS and table grants.
alter publication supabase_realtime add table public.zhoudao_records;
