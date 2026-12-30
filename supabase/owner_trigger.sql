-- The hosted project has a postgres-owned RLS event trigger. Keep it owner-only.
do $block$
begin
 if exists (select from pg_proc p join pg_namespace n on p.pronamespace=n.oid
  where n.nspname='public' and p.proname='rls_auto_enable' and p.prorettype='event_trigger'::regtype and p.proowner='postgres'::regrole)
 then revoke execute on function public.rls_auto_enable() from public,anon,authenticated;
 end if;
end $block$;
