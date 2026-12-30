-- Enable scheduled delivery for members who expressly subscribe to Web Push.
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;
insert into w11.keys values('cron',to_jsonb(gen_random_uuid()::text||gen_random_uuid()::text)) on conflict do nothing;
-- The deployment URL is public. Replace it for a different Supabase project.
create or replace function w11.remind() returns void language plpgsql set search_path='' as $$
declare t timestamp:=now() at time zone 'Asia/Kolkata';
begin
 if exists(select 1 from w11.devices d join w11.members m on d.uid=m.uid join public.pilot_seats s on s.user_id=m.uid,
  lateral jsonb_array_elements(m.settings->'reminders') r where not m.paused and (r->>'enabled')::boolean and r->>'time'=to_char(t,'HH24:MI')
  and (not (r->>'weekdays')::boolean or extract(isodow from t)<=5)) then
  perform net.http_post(url:='https://xapyiwnwswrwghscchnl.supabase.co/functions/v1/lifesync-connect',
   body:=jsonb_build_object('op','due','secret',(select value from w11.keys where name='cron')),timeout_milliseconds:=15000);
 end if;
end $$;
revoke all on function w11.remind() from public,anon,authenticated;
select cron.schedule('lifesync-reminders','* * * * *','select w11.remind()');
