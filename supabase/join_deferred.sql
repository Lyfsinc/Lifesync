-- Server-only Auth app metadata. Never trust user metadata or a submitted role.
create or replace function w11.join_pilot() returns trigger language plpgsql security definer set search_path='' as $$
declare
 kind_requested text;
 target smallint;
begin
 -- Auth can set app_metadata with a later UPDATE in this same transaction.
 select u.raw_app_meta_data->>'lifesync_pilot' into kind_requested from auth.users u where u.id=new.id;
 if not found then return new; end if;
 if kind_requested is null and coalesce(new.email,'') not like '%@pilot.lifesync.invalid' then return new; end if;
 if kind_requested is null or kind_requested not in ('admin','tester') or new.email is null
    or new.email !~ '^[a-z][a-z0-9_]{2,23}@pilot[.]lifesync[.]invalid$'
 then raise exception 'Invitation required'; end if;
 -- The guarded update serializes claims. Losing requests roll back Auth insertion.
 update w11.pilot_invites set redeemed=redeemed+1 where kind=kind_requested
 and redeemed < (case kind_requested when 'admin' then 1 else 4 end);
 if not found then raise exception 'Invitation used'; end if;
 select seat into target from public.pilot_seats where role=kind_requested and user_id is null order by seat limit 1 for update;
 if target is null then raise exception 'Pilot full'; end if;
 update public.pilot_seats set user_id=new.id where seat=target and user_id is null;
 if not found then raise exception 'Seat unavailable'; end if;
 return new;
end $$;
revoke all on function w11.join_pilot() from public,anon,authenticated;
drop trigger if exists lifesync_join on auth.users;
create constraint trigger lifesync_join after insert on auth.users
 deferrable initially deferred for each row execute function w11.join_pilot();
comment on table public.pilot_seats is 'Seat 1 is reserved for the administrator. Tester invitations can claim only seats 2–5. Clearing a UID revokes access without reopening an invitation.';
