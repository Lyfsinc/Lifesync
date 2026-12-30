-- Worlds 14–16. Apply after world12.sql.
create table w11.circles (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid unique not null references w11.members on delete cascade,
 title text not null check(length(title) between 2 and 54),
 invite text unique not null default replace(gen_random_uuid()::text,'-',''),
 expires timestamptz not null default now()+interval '48 hours'
);
create table w11.people (
 uid uuid primary key references w11.members on delete cascade,
 circle uuid not null references w11.circles on delete cascade,
 nickname text not null check(length(nickname) between 1 and 24),
 unique(circle,nickname)
);
create table w11.ticks (
 uid uuid references w11.people on delete cascade, day date, primary key(uid,day)
);
alter table w11.prizes add column award_id uuid unique default gen_random_uuid() not null,
 add column claimed timestamptz, add column delivered timestamptz, add column receipt text unique;
create table w11.sandboxes(
 sub_id text primary key, uid uuid references auth.users on delete cascade,
 plan text not null, status text not null, paid_count int not null default 0,
 updated timestamptz not null default now()
);
create index sandboxes_member on w11.sandboxes(uid);
create table w11.deliveries(
 uid uuid references w11.members on delete cascade, kind text, stamp date,
 sent boolean not null, updated timestamptz default now(), primary key(uid,kind,stamp)
);
alter table w11.circles enable row level security;
alter table w11.people enable row level security;
alter table w11.ticks enable row level security;
alter table w11.sandboxes enable row level security;
alter table w11.deliveries enable row level security;
revoke all on all tables in schema w11 from public,anon,authenticated;

create function w11.v16(p jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); op text:=p->>'action'; self jsonb; is_admin boolean;
 c w11.circles; nick text:=btrim(p->>'nickname'); d date:=(now() at time zone 'Asia/Kolkata')::date;
 monday date:=date_trunc('week',d::timestamp)::date; ref text:=btrim(p->>'receipt');
begin
 if op not in ('family','createFamily','joinFamily','leaveFamily','rotateFamily','checkFamily','claims','claim','fulfill','operations') then
   return w11.member_api(p);
 end if;
 perform pg_advisory_xact_lock(115504);
 self:=w11.dispatch('{"action":"check"}');
 is_admin:=(self->>'admin')::boolean;
 if (op in ('operations','fulfill') or p->>'scope'='admin') and is_admin is not true then raise exception 'Administrator access required.';end if;
 if op='operations' then
  return jsonb_build_object('billing',coalesce((select jsonb_agg(to_jsonb(s)) from
    (select sub_id,plan,status,paid_count,updated from w11.sandboxes where uid=actor order by updated desc limit 10) s),'[]'),
   'sent',(select count(*) from w11.deliveries where sent),'failed',(select count(*) from w11.deliveries where not sent),
   'assigned',(select count(user_id) from public.pilot_seats));
 end if;
 if op in ('claim','claims','fulfill') then
   if op='claim' then
     update w11.prizes set claimed=now() where uid=actor and award_id=(p->>'id')::uuid and claimed is null;
     if not found then raise exception 'Award unavailable or already claimed.';end if;
   elsif op='fulfill' then
     if ref is null or ref !~ '^[A-Za-z0-9._-]{3,60}$' then raise exception 'Enter a valid delivery reference.';end if;
     update w11.prizes set delivered=now(),receipt=ref where award_id=(p->>'id')::uuid and claimed is not null and delivered is null;
     if not found then raise exception 'No pending claim found.';end if;
   end if;
   return coalesce((select jsonb_agg(jsonb_build_object('id',a.award_id,'title',a.title,'month',to_char(a.month,'YYYY-MM'),
      'name',coalesce(m.alias,m.profile->>'name'),'value',g.value_inr,'claimed',a.claimed,'delivered',a.delivered,'receipt',a.receipt)
      order by g.issued desc) from w11.prizes a join w11.members m on m.uid=a.uid join w11.grants g on g.id=a.batch
      where a.uid=actor or (is_admin and p->>'scope'='admin')),'[]');
 end if;
 if not exists(select from w11.members where uid=actor and profile is not null) then raise exception 'Set up your profile first.';end if;
 select v.* into c from w11.circles v join w11.people a on a.circle=v.id where a.uid=actor;
 if op in ('createFamily','joinFamily') then
   if c.id is not null then raise exception 'Leave your current challenge first.';end if;
   if nick is null or length(nick) not between 1 and 24 then raise exception 'Choose a nickname.';end if;
   if op='createFamily' then
     insert into w11.circles(owner_id,title) values(actor,btrim(p->>'title')) returning * into c;
   else
     select * into c from w11.circles where invite=btrim(p->>'invite') and expires>now();
     if c.id is null then raise exception 'Invalid or expired invite.';end if;
   end if;
   if exists(select from w11.people where circle=c.id and lower(nickname)=lower(nick)) then raise exception 'Choose a different nickname.';end if;
   insert into w11.people values(actor,c.id,nick);
 elsif c.id is null then return '{}';
 elsif op='leaveFamily' then
   if c.owner_id=actor then delete from w11.circles where id=c.id;else delete from w11.people where uid=actor;end if;
   return '{}';
 elsif op='rotateFamily' then
   update w11.circles set invite=replace(gen_random_uuid()::text,'-',''),expires=now()+interval '48 hours'
    where owner_id=actor returning * into c;
   if not found then raise exception 'Owner only.';end if;
 elsif op='checkFamily' then
   if p->'done'='true'::jsonb then insert into w11.ticks values(actor,d) on conflict do nothing;
   else delete from w11.ticks where uid=actor and day=d;end if;
 end if;
 return jsonb_build_object('title',c.title,'owner',actor=c.owner_id,'invite',case when actor=c.owner_id then c.invite end,
   'expires',c.expires,'start',monday,'people',(select jsonb_agg(to_jsonb(v) order by v.nickname) from (
     select a.nickname,a.uid=actor as me,count(t.day) as total,coalesce(bool_or(t.day=d),false) as done
     from w11.people a join public.pilot_seats s on s.user_id=a.uid join w11.members m on m.uid=a.uid
       left join w11.ticks t on t.uid=a.uid and t.day between monday and d
     where a.circle=c.id and not m.paused group by a.uid) v));
end $$;
revoke all on function w11.v16(jsonb),w11.member_api(jsonb) from public,anon,authenticated;
grant execute on function w11.v16(jsonb) to authenticated;
create or replace function public.lifesync(request jsonb) returns jsonb language sql security invoker set search_path='' as $$select w11.v16(request)$$;

create function public.ops16(req jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare op text:=req->>'op'; actor uuid:=(req->>'uid')::uuid; d date:=(now() at time zone 'Asia/Kolkata')::date;
begin
 if op='mail' then
   if not exists(select from w11.keys where name='cron' and value=to_jsonb(req->>'secret')) then raise exception 'Invalid job';end if;
   return coalesce((select jsonb_agg(to_jsonb(j)) from (
     select m.uid,u.email,k.kind,k.since,d as stamp,
       (select count(*) from w11.days a where a.uid=m.uid and a.day>=k.since and a.day<d) as days,
       (select jsonb_object_agg(field,progress) from (
         select field,jsonb_build_object('met',count(*) filter(where a.payload->field >=m.profile->field),
          'count',count(*)) progress
         from w11.days a cross join unnest(array['steps','active','water','sleep']) field
         where a.uid=m.uid and a.day>=k.since and a.day<d and jsonb_typeof(a.payload->field)='number'
         group by field) stats) goals
     from w11.members m join public.pilot_seats s on m.uid=s.user_id join auth.users u on u.id=m.uid
     cross join (values ('Weekly',d-7,extract(isodow from d)=1),('Monthly',(d-interval '1 month')::date,extract(day from d)=1),
       ('Annual',(d-interval '1 year')::date,to_char(d,'MMDD')='0101'),('Newsletter',d,extract(day from d)=15)) k(kind,since,due)
     where k.due and m.settings->'mail' ? k.kind and m.profile is not null and not m.paused and u.email_confirmed_at is not null
       and u.email is not null and u.deleted_at is null and (u.banned_until is null or u.banned_until<now())
       and not exists(select from w11.deliveries e where e.uid=m.uid and e.kind=k.kind and e.stamp=d and e.sent)
   ) j),'[]');
 elsif op='sent' then
   insert into w11.deliveries(uid,kind,stamp,sent) values(actor,req->>'kind',(req->>'stamp')::date,(req->>'sent')::boolean)
    on conflict(uid,kind,stamp) do update set sent=excluded.sent,updated=now() where not w11.deliveries.sent;
 elsif op='register' then
   if not exists(select from public.pilot_seats where seat=1 and user_id=actor) then raise exception 'Administrator access required.';end if;
   insert into w11.sandboxes(sub_id,uid,plan,status) values(req->>'id',actor,req->>'plan',req->>'status');
 elsif op='owner' then return to_jsonb(exists(select from w11.sandboxes where sub_id=req->>'id' and uid=actor));
 elsif op='event' then
   update w11.sandboxes set status=req->>'status',paid_count=(req->>'paid')::int,updated=now()
     where sub_id=req->>'id' and paid_count<=(req->>'paid')::int and status not in ('completed','expired','cancelled')
      and (status is distinct from req->>'status' or paid_count<>(req->>'paid')::int);
 else raise exception 'Invalid operation';end if;
 return '{}';
end $$;
revoke all on function public.ops16(jsonb) from public,anon,authenticated;
grant execute on function public.ops16(jsonb) to service_role;
notify pgrst,'reload schema';
