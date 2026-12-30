-- Existing five seats. Only the service can validate an invitation.
create table w11.pilot_invites(
 kind text primary key check (kind in ('admin','tester')),
 digest bytea unique not null check(octet_length(digest)=32),
 redeemed int not null default 0 check(redeemed between 0 and case kind when 'admin' then 1 else 4 end)
);
alter table w11.pilot_invites enable row level security;
revoke all on w11.pilot_invites from public,anon,authenticated;
create function public.pilot_invite_status(invitation text) returns text
language sql stable security definer set search_path='' as $$
 select coalesce((select case when i.redeemed < (case i.kind when 'admin' then 1 else 4 end)
 and exists(select from public.pilot_seats s where s.role=i.kind and s.user_id is null)
 then i.kind else 'full' end from w11.pilot_invites i
 where i.digest=pg_catalog.sha256(pg_catalog.convert_to(invitation,'UTF8'))),'invalid')
$$;
revoke all on function public.pilot_invite_status(text) from public,anon,authenticated;
grant execute on function public.pilot_invite_status(text) to service_role;

-- Server-only Auth app metadata. Never trust user metadata or a submitted role.
create function w11.join_pilot() returns trigger language plpgsql security definer set search_path='' as $$
declare
 kind_requested text := new.raw_app_meta_data->>'lifesync_pilot';
 target smallint;
begin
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
create trigger lifesync_join after insert on auth.users for each row execute function w11.join_pilot();
comment on table public.pilot_seats is 'Seat 1 is reserved for the administrator. Tester invitations can claim only seats 2–5. Clearing a UID revokes access without reopening an invitation.';
