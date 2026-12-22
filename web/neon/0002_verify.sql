-- Run after 0002_spin_priority.sql.
-- Expect: RLS enabled, one SELECT policy, and owner-only INSERT/UPDATE policies.

select c.relname as table_name, c.relrowsecurity as rls_enabled
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
 where n.nspname = 'public'
   and c.relname = 'kesht_spin_priorities';

select tablename, cmd, policyname
  from pg_policies
 where schemaname = 'public'
   and tablename = 'kesht_spin_priorities'
 order by cmd;

select p.proname as function_name, p.prosecdef as security_definer
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'public'
   and p.proname = 'set_kesht_spin_priorities';
-- Expected security_definer = false (SECURITY INVOKER).

-- The rows below should show the shared priorities for keshts visible to this account.
select kesht_id, member_ids, updated_at
  from public.kesht_spin_priorities
 order by updated_at desc;
