-- 08:00 IST and a single retry at 09:00. The worker also requires explicit sender enablement.
create function w11.digests() returns void language plpgsql set search_path='' as $$
begin
 if exists(select from w11.members m join public.pilot_seats s on s.user_id=m.uid where not m.paused and jsonb_array_length(m.settings->'mail')>0) then
   perform net.http_post(url:='https://xapyiwnwswrwghscchnl.supabase.co/functions/v1/lifesync-services',
     body:=jsonb_build_object('op','mail','secret',(select value from w11.keys where name='cron')),timeout_milliseconds:=45000);
 end if;
end $$;
revoke all on function w11.digests() from public,anon,authenticated;
select cron.schedule('lifesync-digests','30 2,3 * * *','select w11.digests()');
