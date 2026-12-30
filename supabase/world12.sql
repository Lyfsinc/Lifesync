-- Apply after world11.sql. Retain real receipts. The closed pilot has no legacy sales.
alter table w11.members drop constraint members_plan_check, drop constraint members_tier_check, alter column tier set default 'Free';
alter table w11.ledger drop constraint ledger_tier_check;
update w11.members set plan=case plan when 'Monthly' then 'Pro Monthly' when 'Annual' then 'Pro Annual' else 'Free' end,
 tier=case tier when 'Monthly' then 'Pro Monthly' when 'Annual' then 'Pro Annual' else 'Free' end;
update w11.ledger set tier='Pro '||tier where tier in ('Annual','Monthly');
alter table w11.members add constraint members_plan_check check(plan in ('Free','Plus Monthly','Plus Annual','Pro Monthly','Pro Annual')),
 add constraint members_tier_check check(tier in ('Free','Plus Monthly','Plus Annual','Pro Monthly','Pro Annual'));
alter table w11.ledger add constraint ledger_tier_check check(tier in ('Plus Monthly','Plus Annual','Pro Monthly','Pro Annual')) not valid;

create table w11.imports(
 uid uuid references w11.members on delete cascade, source text check(source in ('file','google')),
 day date, payload jsonb not null, primary key(uid,source,day)
);
create table w11.links(uid uuid primary key references w11.members on delete cascade,
 nonce text,deadline timestamptz, refresh_token text, synced timestamptz);
create table w11.devices(endpoint text primary key, uid uuid not null references w11.members on delete cascade, subscription jsonb not null, last_sent timestamp);
create index devices_user on w11.devices(uid);
create table w11.keys(name text primary key, value jsonb not null);
alter table w11.imports enable row level security;
alter table w11.links enable row level security;
alter table w11.devices enable row level security;
alter table w11.keys enable row level security;
revoke all on all tables in schema w11 from public,anon,authenticated;
create or replace function w11.company(p jsonb, actor uuid, m date) returns jsonb language plpgsql set search_path='' as $$
declare
 op text:=p->>'action'; who uuid; cost bigint; spent bigint; cap bigint; n int; batchid uuid; ts timestamptz:=now();
 month_start date:=date_trunc('month',now() at time zone 'Asia/Kolkata')::date;
 active_ids jsonb; t text:=p->>'tier'; award text:=btrim(p->>'title');
begin
 if not exists(select 1 from public.pilot_seats where user_id=actor and seat=1) then raise exception 'Administrator access required.'; end if;
 if op='overview' then
  select coalesce(jsonb_agg(to_jsonb(r) order by r.created), '[]') into active_ids from (
    select s.user_id uid, s.seat, s.role, coalesce(a.profile->>'name','Seat '||s.seat) as name, a.alias,coalesce(a.tier,'Free') tier,
    coalesce(a.plan,'Free') plan,(extract(epoch from u.created_at)*1000)::bigint created,
    (extract(epoch from a.expires)*1000)::bigint expires,coalesce(a.paused,false)::int paused, s.user_id=actor self,
    max(d.day) as last,count(*) filter(where d.day>=m-interval '1 month' and d.day<m) as before,
    count(*) filter(where d.day>=m and d.day<m+interval '1 month') as during
    from public.pilot_seats s join auth.users u on s.user_id=u.id left join w11.members a on s.user_id=a.uid left join w11.days d on d.uid=a.uid
    group by s.seat,u.id,a.uid
  ) r;
  return jsonb_build_object('month',to_char(m,'YYYY-MM'),'users',active_ids,
   'winners',coalesce((select jsonb_agg(jsonb_build_object('alias',alias,'points',points) order by pos) from w11.ranking(m) where pos<=10),'[]'),
   'candidates',coalesce((select jsonb_agg(alias order by pos) from w11.ranking(m)),'[]'),
   'receipts',coalesce((select jsonb_agg(to_jsonb(l)||jsonb_build_object('posted',(extract(epoch from l.posted)*1000)::bigint) order by posted desc) from w11.ledger l where date_trunc('month',posted at time zone 'Asia/Kolkata')::date=m),'[]'),
   'grants',coalesce((select jsonb_agg(to_jsonb(g)||jsonb_build_object('issued',(extract(epoch from g.issued)*1000)::bigint) order by issued desc) from w11.grants g where month=m),'[]'),
   'budget',coalesce((select amount from w11.budgets where month=m),0),
   'income',coalesce((select jsonb_agg(to_jsonb(k)) from (select to_char(posted at time zone 'Asia/Kolkata','YYYY-MM') as month,sum(amount) amount from w11.ledger where (posted at time zone 'Asia/Kolkata')::date>=m-interval '5 months' and (posted at time zone 'Asia/Kolkata')::date<m+interval '1 month' group by 1) k),'[]'));
 end if;
 if op in ('budget','award') then
  cost:=(p->>'amount')::bigint;
  if cost is null or cost<0 or cost>100000000 then raise exception 'Invalid amount.'; end if;
  insert into w11.budgets(month,amount) values(m,0) on conflict do nothing;
  select amount into cap from w11.budgets where month=m for update;
  select coalesce(sum(value_inr::bigint*quantity),0) into spent from w11.grants where month=m;
  if op='budget' then
    if cost<spent then raise exception 'Budget cannot fall below committed awards.'; end if;
    update w11.budgets set amount=cost where month=m;
  else
    if m>=month_start then raise exception 'Select a completed month.'; end if;
    if not coalesce(jsonb_typeof(p->'aliases')='array' and length(award) between 1 and 60 and length(p->>'detail')<=320,false) then raise exception 'Check the award details.'; end if;
    n:=jsonb_array_length(p->'aliases');
    if n not between 1 and 10 or n<>(select count(*) from w11.ranking(m) where (pos<=10 or n=1) and (p->'aliases') ? alias) then raise exception 'Check your selected recipients.'; end if;
    if spent+n*cost>cap then raise exception 'Insufficient reward budget.'; end if;
    insert into w11.grants(month,title,quantity,value_inr,art) values(m,award,n,cost,(p->>'art')::int) returning id into batchid;
    insert into w11.prizes(uid,month,title,detail,position,batch) select r.uid,m,award,btrim(p->>'detail'),r.pos,batchid from w11.ranking(m) r where (p->'aliases') ? r.alias;
    if (select count(*) from w11.prizes where batch=batchid)<>n then raise exception 'Ranking changed. Please reselect.';end if;
  end if;
 elsif op in ('pause','plan','receipt') then
   who:=(p->>'uid')::uuid;
   if not exists(select 1 from public.pilot_seats where user_id=who) then raise exception 'Member not found.'; end if;
   insert into w11.members(uid) values(who) on conflict do nothing;
   if op='pause' then
    if actor=who then raise exception 'The administrator cannot pause their own account.';end if;
    update w11.members set paused=(p->>'paused')::boolean where uid=who;
   elsif op='plan' then
    update w11.members set tier=t,expires=case when t like '% Annual' then ts+interval '1 year' when t like '% Monthly' then ts+interval '1 month' else null end where uid=who;
   else
    if m<>month_start or (p->>'amount')::int<1 then raise exception 'Enter a positive amount in the current month.';end if;
    insert into w11.ledger(ref,member,amount,kind,tier) values(p->>'ref',who, (case when p->>'kind'='Refund' then -1 else 1 end)*(p->>'amount')::int,p->>'kind',t);
   end if;
 else raise exception 'Invalid company action.';end if;
 return jsonb_build_object('ok',true);
exception when unique_violation then raise exception 'This award or receipt already exists. No changes were made.';
end $$;

-- Keep imports out of the challenge scoring path and company activity dates.
create function w11.merge_source(person uuid,origin text,rows_ jsonb) returns int language plpgsql set search_path='' as $$
declare entry record; d date; n int:=0;
begin
 if jsonb_typeof(rows_) is distinct from 'object' then raise exception 'Expected daily totals.'; end if;
 for entry in select * from jsonb_each(rows_) loop
  d:=entry.key::date;
  if d<'1900-01-01' or d>(now() at time zone 'Asia/Kolkata')::date or d::text<>entry.key or n>=366
  or jsonb_typeof(entry.value)<>'object' or entry.value='{}'
  or exists(select from jsonb_each(entry.value) e where jsonb_typeof(e.value)<>'number'
    or (e.value::text)::numeric not between 0 and case e.key when 'steps' then 200000 when 'distance' then 1000 when 'sleep' then 24 when 'active' then 1440 when 'water' then 30000 else -1 end)
  then raise exception 'Check the dates and daily totals.'; end if;
  insert into w11.imports values(person,origin,d,entry.value) on conflict(uid,source,day) do update set payload=excluded.payload;
  n:=n+1;
 end loop;
 return n;
end $$;
create function w11.member_api(p jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); op text:=p->>'action'; response jsonb;
begin
 if op in ('importFile','clearFile','clearDay') then
  perform w11.dispatch('{"action":"check"}');
  perform pg_advisory_xact_lock(115504);
  if op='importFile' then return jsonb_build_object('days',w11.merge_source(actor,'file',p->'rows')); end if;
  if op='clearDay' then
    response:=w11.dispatch(p||'{"action":"entry","data":{}}'::jsonb);
    delete from w11.imports where uid=actor and day=(p->>'day')::date;
    return response;
  end if;
  delete from w11.imports where uid=actor and source='file';
  return '{"ok":true}';
 end if;
 response:=w11.dispatch(p);
 if op='load' and p->>'scope' is distinct from 'admin' then
  return response||jsonb_build_object('uid',actor,'linked',exists(select from w11.links where uid=actor and refresh_token is not null),
   'synced',(select synced from w11.links where uid=actor),
   'imports',coalesce((select jsonb_object_agg(source,rows_) from (select source,jsonb_object_agg(day::text,payload) rows_ from w11.imports where uid=actor group by source) a),'{}'));
 end if;
 return response;
end $$;
revoke all on function w11.merge_source(uuid,text,jsonb),w11.member_api(jsonb),w11.dispatch(jsonb) from public,anon,authenticated;
grant execute on function w11.member_api(jsonb) to authenticated;
create or replace function public.lifesync(request jsonb) returns jsonb language sql security invoker set search_path='' as $$select w11.member_api(request)$$;

-- Edge function only. No browser, including a company admin, can call this.
create function public.lifesync_worker(req jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid:=(req->>'uid')::uuid; op text:=req->>'op'; value_ jsonb; stamp timestamp:=date_trunc('minute',now() at time zone 'Asia/Kolkata'); n int;
begin
 if op='keys' then
   insert into w11.keys values('vapid',req->'keys') on conflict do nothing;
   return (select value from w11.keys where name='vapid');
 end if;
 if op='due' then
  if not exists(select from w11.keys where name='cron' and value=to_jsonb(req->>'secret')) then raise exception 'Invalid job'; end if;
  with due as (update w11.devices d set last_sent=stamp from w11.members m join public.pilot_seats s on s.user_id=m.uid join auth.users u on u.id=m.uid
   where m.uid=d.uid and not m.paused and u.deleted_at is null and (u.banned_until is null or u.banned_until<now())
    and d.last_sent is distinct from stamp and exists(select from jsonb_array_elements(m.settings->'reminders') r
     where (r->>'enabled')::boolean and r->>'time'=to_char(stamp,'HH24:MI') and (not (r->>'weekdays')::boolean or extract(isodow from stamp)<=5))
   returning d.subscription) select jsonb_agg(subscription) into value_ from due;
   return coalesce(value_,'[]');
 end if;
 if op='expired' then delete from w11.devices where endpoint=req->>'endpoint';return '{}'; end if;
 if not exists(select from public.pilot_seats s join w11.members m on s.user_id=m.uid where s.user_id=actor and not m.paused and m.profile is not null)
 then raise exception 'Seat unavailable';end if;
 if op='push' then
   delete from w11.devices where uid=actor and endpoint=req#>>'{sub,endpoint}';
   if (select count(*) from w11.devices where uid=actor)>=5 then raise exception 'Too many devices';end if;
   insert into w11.devices(endpoint,uid,subscription) values(req#>>'{sub,endpoint}',actor,req->'sub');
 elsif op='unpush' then delete from w11.devices where uid=actor and endpoint=req->>'endpoint';
 elsif op='device' then return to_jsonb(exists(select from w11.devices where uid=actor and endpoint=req->>'endpoint'));
 elsif op='start' then
  insert into w11.links(uid,nonce,deadline) values(actor,req->>'nonce',now()+interval '10 minutes')
    on conflict(uid) do update set nonce=excluded.nonce,deadline=excluded.deadline;
 elsif op='verify' then
  update w11.links set nonce=null where uid=actor and nonce=req->>'nonce' and deadline>now();
  if not found then raise exception 'Consent expired'; end if;
 elsif op='token' then return (select to_jsonb(refresh_token) from w11.links where uid=actor);
 elsif op='sync' then
  perform pg_advisory_xact_lock(115504);
  update w11.links set refresh_token=coalesce(req->>'token',refresh_token),synced=now() where uid=actor and (req->>'token' is not null or refresh_token=req->>'previous');
  if not found then raise exception 'Connection changed'; end if;
  delete from w11.imports where uid=actor and source='google' and (day>=(req->>'start')::date or req->>'token' is not null);
  n:=w11.merge_source(actor,'google',req->'rows');
  return to_jsonb(n);
 elsif op='disconnect' then
  perform pg_advisory_xact_lock(115504);
  delete from w11.links where uid=actor;
  delete from w11.imports where uid=actor and source='google';
 else raise exception 'Unknown operation';end if;
 return '{}';
end $$;
revoke all on function public.lifesync_worker(jsonb) from public,anon,authenticated;
grant execute on function public.lifesync_worker(jsonb) to service_role;
notify pgrst,'reload schema';
