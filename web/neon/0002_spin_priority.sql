-- Kesht — shared prize-wheel priority settings.
-- Run this once in the Neon SQL editor AFTER 0001_init.sql.
-- Safe to run again.

create table if not exists public.kesht_spin_priorities (
  kesht_id   text primary key references public.keshts (id) on delete cascade,
  member_ids text[] not null default '{}'::text[],
  updated_at timestamptz not null default now()
);

create index if not exists kesht_spin_priorities_updated_idx
  on public.kesht_spin_priorities (updated_at desc);

alter table public.kesht_spin_priorities enable row level security;

drop policy if exists kesht_spin_priorities_select on public.kesht_spin_priorities;
create policy kesht_spin_priorities_select on public.kesht_spin_priorities
  for select to authenticated
  using (public.is_kesht_member(kesht_id));

drop policy if exists kesht_spin_priorities_insert on public.kesht_spin_priorities;
create policy kesht_spin_priorities_insert on public.kesht_spin_priorities
  for insert to authenticated
  with check (public.is_kesht_owner(kesht_id));

drop policy if exists kesht_spin_priorities_update on public.kesht_spin_priorities;
create policy kesht_spin_priorities_update on public.kesht_spin_priorities
  for update to authenticated
  using (public.is_kesht_owner(kesht_id))
  with check (public.is_kesht_owner(kesht_id));

-- The function validates that every selected member belongs to this kesht.
-- SECURITY INVOKER is important: the table's owner-only RLS policies remain active.
create or replace function public.set_kesht_spin_priorities(
  p_kesht_id text,
  p_member_ids text[]
)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_invalid_count integer;
  v_member_ids text[] := coalesce(p_member_ids, '{}'::text[]);
begin
  if p_kesht_id is null or p_kesht_id = '' then
    raise exception 'kesht_id_required';
  end if;

  select count(*) into v_invalid_count
    from unnest(v_member_ids) as selected(member_id)
   where not exists (
     select 1
       from public.members m
      where m.id = selected.member_id
        and m.kesht_id = p_kesht_id
   );

  if v_invalid_count > 0 then
    raise exception 'priority_member_invalid';
  end if;

  insert into public.kesht_spin_priorities (kesht_id, member_ids, updated_at)
  values (p_kesht_id, v_member_ids, now())
  on conflict (kesht_id) do update
    set member_ids = excluded.member_ids,
        updated_at = now();
end;
$$;

grant usage on schema public to authenticated;
grant select, insert, update on public.kesht_spin_priorities to authenticated;

revoke all on function public.set_kesht_spin_priorities(text, text[]) from public;
grant execute on function public.set_kesht_spin_priorities(text, text[]) to authenticated;
