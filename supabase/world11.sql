-- LifeSync World 11. Intended for a new Supabase project, once.
create schema w11;
revoke all on schema w11 from public, anon, authenticated;
create table public.pilot_seats (
 seat smallint primary key check(seat between 1 and 5),
 role text generated always as (case when seat=1 then 'admin' else 'tester' end) stored,
 user_id uuid unique references auth.users(id) on delete set null
);
insert into public.pilot_seats(seat) values (1),(2),(3),(4),(5);
alter table public.pilot_seats enable row level security;
revoke all on public.pilot_seats from public,anon,authenticated;
comment on table public.pilot_seats is 'Owner assigns an existing Supabase Auth UID in user_id. Seat 1 is the only administrator. Clear the UID to revoke access.';
create table w11.members (
 uid uuid primary key references auth.users(id) on delete cascade,
 profile jsonb, settings jsonb, rev int not null default 0, srev int not null default 0,
 alias text check(alias ~ '^[A-Za-z][A-Za-z0-9_-]{2,19}$'),
 plan text not null default 'Free' check(plan in ('Free','Monthly','Annual','Lifetime')),
 tier text not null default 'Starter' check(tier in ('Starter','Monthly','Annual','Lifetime')),
 expires timestamptz, paused boolean not null default false
);
create unique index alias_lower on w11.members(lower(alias));
create table w11.days (
 uid uuid references w11.members(uid) on delete cascade, day date,
 payload jsonb not null, rev int not null, scored timestamptz, primary key(uid,day)
);
create table w11.budgets(month date primary key, amount bigint not null check(amount between 0 and 100000000));
create table w11.grants(id uuid primary key default gen_random_uuid(), month date not null, title text not null, quantity int not null check(quantity between 1 and 10),value_inr int not null check(value_inr between 0 and 100000000),issued timestamptz not null default now(),art int not null check(art between 0 and 79));
create table w11.prizes(uid uuid references w11.members(uid) on delete cascade, month date, title text, detail text, position int not null, batch uuid not null references w11.grants(id), primary key(uid,month,title));
create index prize_batch on w11.prizes(batch);
create table w11.ledger(ref text primary key check(ref ~ '^[a-zA-Z0-9._-]{3,48}$'), member uuid references auth.users(id) on delete set null, amount int not null check(abs(amount) between 1 and 100000000), posted timestamptz not null default now(), kind text not null check(kind in ('Payment','Refund')), tier text not null check(tier in ('Monthly','Annual','Lifetime')));
create index ledger_member on w11.ledger(member);
alter table w11.members enable row level security;
alter table w11.days enable row level security;
alter table w11.prizes enable row level security;
alter table w11.ledger enable row level security;
alter table w11.grants enable row level security;
alter table w11.budgets enable row level security;
revoke all on all tables in schema w11 from public,anon,authenticated;

create function w11.ranking(m date) returns table(uid uuid,alias text,points int,pos bigint)
language sql stable set search_path='' as $$
 select a.uid,a.alias,10*count(*)::int,row_number() over(order by count(*) desc,max(d.scored),a.uid)
 from w11.members a join public.pilot_seats s on s.user_id=a.uid join w11.days d on d.uid=a.uid
 where d.day>=m and d.day<m+interval '1 month' and d.scored is not null and not a.paused and a.alias is not null
 group by a.uid,a.alias order by 4
$$;

create function w11.company(p jsonb, actor uuid, m date) returns jsonb language plpgsql set search_path='' as $$
declare
 op text:=p->>'action'; who uuid; cost bigint; spent bigint; cap bigint; n int; batchid uuid; ts timestamptz:=now();
 month_start date:=date_trunc('month',now() at time zone 'Asia/Kolkata')::date;
 active_ids jsonb; t text:=p->>'tier'; award text:=btrim(p->>'title');
begin
 if not exists(select 1 from public.pilot_seats where user_id=actor and seat=1) then raise exception 'Administrator access required.'; end if;
 if op='overview' then
  select coalesce(jsonb_agg(to_jsonb(r) order by r.created), '[]') into active_ids from (
    select s.user_id uid, s.seat, s.role, coalesce(a.profile->>'name','Seat '||s.seat) as name, a.alias,coalesce(a.tier,'Starter') tier,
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
    update w11.members set tier=t,expires=case when t='Annual' then ts+interval '1 year' when t='Monthly' then ts+interval '1 month' else null end where uid=who;
   else
    if m<>month_start or (p->>'amount')::int<1 then raise exception 'Enter a positive amount in the current month.';end if;
    insert into w11.ledger(ref,member,amount,kind,tier) values(p->>'ref',who, (case when p->>'kind'='Refund' then -1 else 1 end)*(p->>'amount')::int,p->>'kind',t);
   end if;
 else raise exception 'Invalid company action.';end if;
 return jsonb_build_object('ok',true);
exception when unique_violation then raise exception 'This award or receipt already exists. No changes were made.';
end $$;


-- One server-side boundary. No API role can read tables or call internal helpers directly.
create function w11.dispatch(p jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare
 actor uuid:=auth.uid(); slot int; a w11.members; op text:=p->>'action'; v jsonb; plan_name text;
 today date:=(now() at time zone 'Asia/Kolkata')::date; m date; k date; revnum int; n int; nick text;
begin
 select seat into slot from public.pilot_seats where user_id=actor for share;
 if actor is null or slot is null or not exists(
  select 1 from auth.users u join auth.sessions s on u.id=s.user_id
  where u.id=actor and s.id=(auth.jwt()->>'session_id')::uuid and u.email_confirmed_at is not null and u.deleted_at is null
   and not coalesce(u.is_anonymous,false) and (u.banned_until is null or u.banned_until<now()) and (s.not_after is null or s.not_after>now())
 ) then raise exception 'This account has no active pilot seat.';end if;
 if pg_column_size(p)>131072 then raise exception 'Entry is too large.'; end if;
 if op not in ('check','load','board') or p->>'scope'='admin' then perform pg_advisory_xact_lock(115504); end if;
 select * into a from w11.members where uid=actor;
 if coalesce(a.paused,false) and slot<>1 then raise exception 'Pilot access is paused.';end if;
 if op='check' and coalesce(p->>'scope','')<>'admin' then return jsonb_build_object('admin',slot=1,'seat',slot,'settings',a.settings);end if;
 if p->>'scope'='admin' or op='board' then
  if coalesce(p->>'month','') !~ '^\d{4}-(0[1-9]|1[0-2])$' then raise exception 'Choose a valid month.'; end if;
  m:=((p->>'month')||'-01')::date;
  if m>today or m<'1900-01-01' then raise exception 'Choose an available month.';end if;
  if p->>'scope'='admin' then
    if slot<>1 then raise exception 'Administrator access required.'; end if;
    return w11.company(p,actor,m);
  end if;
  return (select jsonb_build_object('rows',coalesce(jsonb_agg(jsonb_build_object('alias',r.alias,'points',r.points,'me',r.uid=actor) order by pos) filter(where r.pos<=10),'[]'),'rank',coalesce(max(r.pos) filter(where r.uid=actor),0),'points',coalesce(max(r.points) filter(where r.uid=actor),0),'count',count(*)) from w11.ranking(m) r);
 end if;
 if op='load' then
  return jsonb_build_object('profile',a.profile,'rev',coalesce(a.rev,0),'settings',a.settings,'settingsRev',coalesce(a.srev,0),
   'name','','admin',slot=1,'seat',slot,'plan',coalesce(a.plan,'Free'),'alias',coalesce(a.alias,''),
   'log',coalesce((select jsonb_object_agg(day::text,payload) from w11.days where uid=actor),'{}'),
   'revisions',coalesce((select jsonb_object_agg(day::text,rev) from w11.days where uid=actor),'{}'),
   'awards',coalesce((select jsonb_agg(jsonb_build_object('month',to_char(pr.month,'YYYY-MM'),'title',pr.title,'detail',pr.detail,'position',pr.position,'value_inr',g.value_inr,'art',g.art,'awarded',(extract(epoch from g.issued)*1000)::bigint) order by g.issued desc) from w11.prizes pr join w11.grants g on g.id=pr.batch where pr.uid=actor),'[]'));
 end if;
 if op='profile' then
  v:=p->'profile';
  if (p->>'rev')::int is distinct from coalesce(a.rev,0) then raise exception 'Profile changed. Reload before editing.';end if;
  if not coalesce(length(btrim(v->>'name')) between 1 and 36 and jsonb_typeof(v->'name')='string'
    and v->>'mode' in ('Lite','Standard','Advanced') and jsonb_array_length(v->'goals') between 1 and 3 and jsonb_array_length(v->'habits')<=20
    and (v->>'steps')::numeric between 1 and 150000 and (v->>'active')::numeric between 1 and 1440 and (v->>'sleep')::numeric between 1 and 24 and (v->>'water')::numeric between 1 and 30000 and (v->>'glass')::numeric between 10 and 5000,false)
    or exists(select from jsonb_array_elements(v->'habits') e where jsonb_typeof(e)<>'string' or length(btrim(e#>>'{}')) not between 1 and 40)
    or exists(select from jsonb_array_elements_text(v->'goals') e where e not in ('Movement','Hydration','Sleep','Mood','Habits','Nutrition','Screen time','Training','Symptoms','Cycle','Measurements','Journal')) then raise exception 'Check your profile and goals.';end if;
  v:=jsonb_set(v,'{name}',to_jsonb(btrim(v->>'name')));
  insert into w11.members as mm(uid,profile,rev) values(actor,v,1) on conflict(uid) do update set profile=v,rev=mm.rev+1 returning rev into n;
  return jsonb_build_object('profile',v,'rev',n);
 end if;
 if a.profile is null then raise exception 'Set up your profile first.';end if;
 if op='settings' then
  v:=p->'settings';
  if (p->>'rev')::int is distinct from a.srev then raise exception 'Settings changed. Reload before saving.';end if;
  if not coalesce(v->>'theme' in ('System','Light','Dark') and v->>'color' in ('Violet','Teal','Ocean','Indigo','Sunset','Berry')
   and jsonb_typeof(v->'compact')='boolean' and jsonb_typeof(v->'portrait')='boolean' and (v->>'illustration')::int between 0 and 79 and jsonb_typeof(v->'artwork')='object'
   and (v#>>'{avatar,seed}')::int between 0 and 100000 and (v#>>'{avatar,style}')::int between 0 and 45
   and (v#>>'{avatar,skin}') ~ '^[a-fA-F0-9]{6}$' and (v#>>'{avatar,hair}') ~ '^[a-fA-F0-9]{6}$' and (v#>>'{avatar,background}') ~ '^[a-fA-F0-9]{6}$'
   and jsonb_array_length(v->'reminders')<=8 and jsonb_array_length(v->'mail')<=4,false)
   or exists(select from jsonb_each(v->'artwork') e where jsonb_typeof(e.value)<>'number' or (e.value::text)::int not between 0 and 79)
   or exists(select from jsonb_array_elements(v->'reminders') r where not coalesce(length(btrim(r->>'label')) between 1 and 55 and jsonb_typeof(r->'label')='string' and r->>'time' ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' and jsonb_typeof(r->'enabled')='boolean' and jsonb_typeof(r->'weekdays')='boolean',false))
   or exists(select from jsonb_array_elements_text(v->'mail') e where e not in ('Weekly','Monthly','Annual','Newsletter')) then raise exception 'Invalid settings. Check the colours and reminders.'; end if;
  update w11.members set settings=v,srev=srev+1 where uid=actor returning srev into n;
  return jsonb_build_object('rev',n,'settings',v);
 elsif op='entry' then
  k:=(p->>'day')::date;v:=p->'data';
  if k is null or k<'1900-01-01' or k>today or jsonb_typeof(v) is distinct from 'object' then raise exception 'Choose a valid day and entry.';end if;
  if exists(select from jsonb_each(v) e where jsonb_typeof(e.value) not in ('string','number') or length(e.key)>46 or length(e.value#>>'{}')>1800) then raise exception 'Check your entry.';end if;
  select rev into revnum from w11.days where day=k and uid=actor;
  if (p->>'rev')::int is distinct from coalesce(revnum,0) then raise exception 'This day changed on another device. Reload to see it.';end if;
  if v='{}' then delete from w11.days where day=k and uid=actor; n:=0;
  else
   insert into w11.days as d(uid,day,payload,rev,scored) values(actor,k,v,1,case when k=today and a.alias is not null then clock_timestamp() end)
    on conflict(uid,day) do update set payload=v,rev=d.rev+1,scored=coalesce(d.scored,excluded.scored) returning rev into n;
  end if;
  return jsonb_build_object('rev',n);
 elsif op='join' then
  nick:=btrim(p->>'alias');
  if a.alias is not null or nick is null or nick !~ '^[A-Za-z][A-Za-z0-9_-]{2,19}$' then raise exception 'Check your challenge nickname.';end if;
  update w11.members set alias=nick where uid=actor;
  update w11.days set scored=coalesce(scored,clock_timestamp()) where uid=actor and day=today;
  return jsonb_build_object('alias',nick);
 elsif op='leave' then
  update w11.members set alias=null where uid=actor;
  update w11.days set scored=null where uid=actor;
  return jsonb_build_object('alias','');
 elsif op='plan' then
  update w11.members set plan=p->>'plan' where uid=actor;
 elsif op='erase' and p->>'confirm'='DELETE' then
  update w11.ledger set member=null where member=actor;
  delete from w11.members where uid=actor;
 else raise exception 'Action unavailable.'; end if;
 return jsonb_build_object('ok',true);
exception when unique_violation then raise exception 'Nickname already taken.';
end $$;
revoke all on all functions in schema w11 from public,anon,authenticated;
grant usage on schema w11 to authenticated;
grant execute on function w11.dispatch(jsonb) to authenticated;
create function public.lifesync(request jsonb) returns jsonb language sql security invoker set search_path='' as $$select w11.dispatch(request)$$;
revoke all on function public.lifesync(jsonb) from public,anon,authenticated;
grant execute on function public.lifesync(jsonb) to authenticated;
notify pgrst,'reload schema';
