-- Run after 0003_spin_priority_sequence.sql to verify the sequence migration.
select column_name, data_type
from information_schema.columns
where table_schema = 'public'
  and table_name = 'kesht_spin_priorities'
  and column_name in ('member_ids', 'remaining_member_ids')
order by column_name;

select routine_name, security_type
from information_schema.routines
where routine_schema = 'public'
  and routine_name in ('set_kesht_spin_priorities', 'consume_kesht_spin_priority')
order by routine_name;

select kesht_id, member_ids, remaining_member_ids, updated_at
from public.kesht_spin_priorities
order by updated_at desc;
