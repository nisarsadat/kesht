-- Kesht — one-time priority sequence for the prize wheel.
-- Run AFTER 0002_spin_priority.sql. Safe to run again.

do $$
begin
  if not exists (
    select 1 from information_schema.columns
     where table_schema = 'public'
       and table_name = 'kesht_spin_priorities'
       and column_name = 'remaining_member_ids'
  ) then
    alter table public.kesht_spin_priorities
      add column remaining_member_ids text[] not null default '{}'::text[];

    -- Existing priority selections start a fresh sequence once, when the
    -- progress column is first introduced.
    update public.kesht_spin_priorities
       set remaining_member_ids = member_ids;
  end if;
end;
$$;

-- Saving a new selection resets the one-time priority sequence.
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

  insert into public.kesht_spin_priorities
    (kesht_id, member_ids, remaining_member_ids, updated_at)
  values
    (p_kesht_id, v_member_ids, v_member_ids, now())
  on conflict (kesht_id) do update
    set member_ids = excluded.member_ids,
        remaining_member_ids = excluded.remaining_member_ids,
        updated_at = now();
end;
$$;

-- Called after a winner is confirmed/paid. This narrow SECURITY DEFINER RPC
-- permits owners and managers who can edit a round to advance the queue, while
-- the separate selection-setting RPC and direct table writes remain owner-only.
create or replace function public.consume_kesht_spin_priority(
  p_kesht_id text,
  p_winner_member_id text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_kesht_id is null or p_kesht_id = '' or p_winner_member_id is null or p_winner_member_id = '' then
    raise exception 'priority_winner_required';
  end if;

  if not public.can_edit_kesht(p_kesht_id) then
    raise exception 'not_allowed_to_record_spin';
  end if;

  update public.kesht_spin_priorities
     set remaining_member_ids = array_remove(remaining_member_ids, p_winner_member_id),
         updated_at = now()
   where kesht_id = p_kesht_id
     and p_winner_member_id = any(member_ids)
     and p_winner_member_id = any(remaining_member_ids);
end;
$$;

revoke all on function public.set_kesht_spin_priorities(text, text[]) from public;
revoke all on function public.consume_kesht_spin_priority(text, text) from public;
grant execute on function public.set_kesht_spin_priorities(text, text[]) to authenticated;
grant execute on function public.consume_kesht_spin_priority(text, text) to authenticated;
