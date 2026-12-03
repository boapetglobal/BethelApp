-- =============================================================================
-- BETHEL — keep chat author names in step with profile changes
-- Messages snapshot the author name so the feed never joins profiles. This
-- trigger keeps that snapshot current, including when an account is anonymised.
-- =============================================================================

create or replace function private.sync_department_message_author()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.display_name is distinct from old.display_name then
    update public.department_messages
       set author_name = coalesce(nullif(new.display_name, ''), 'Member')
     where author_id = new.id;
  end if;
  return new;
end;
$$;

revoke all on function private.sync_department_message_author() from public;

drop trigger if exists profiles_sync_department_messages on public.profiles;

create trigger profiles_sync_department_messages
  after update of display_name on public.profiles
  for each row execute function private.sync_department_message_author();
