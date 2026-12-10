-- Run once in a NEW Supabase project. No user credentials or private letters belong in Git.
begin;
create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 display_name text not null check (length(display_name) between 1 and 60)
);
create table public.gardens (
 id uuid primary key default gen_random_uuid(), name text not null default 'Nuestro jardín',
 start_date date not null default '2026-12-10', bloom_date date not null default '2027-10-01',
 created_at timestamptz not null default now(), check(bloom_date>start_date)
);
create table public.garden_members (
 garden_id uuid references public.gardens on delete cascade, user_id uuid references public.profiles on delete cascade,
 role text not null check(role in ('admin','player')), primary key(garden_id,user_id), unique(garden_id,role)
);
create table public.garden_settings (
 garden_id uuid primary key references public.gardens on delete cascade,
 stage_thresholds jsonb not null default '[0,0.04,0.14,0.29,0.47,0.65,0.84,1]',
 insect_probability numeric not null default 0.38 check(insect_probability between 0 and 1),
 final_letter text not null default 'Hoy, mi amor, por fin puedo florecer a tu lado.' check(length(final_letter) between 1 and 12000)
);
create table public.daily_history (
 garden_id uuid references public.gardens on delete cascade, day date not null,
 watered boolean not null default false, pets int not null default 0 check(pets between 0 and 20),
 bugs int not null check(bugs between 0 and 3), cleared int not null default 0 check(cleared between 0 and bugs),
 primary key(garden_id,day)
);
create table public.care_actions (
 id uuid primary key, garden_id uuid not null references public.gardens on delete cascade,
 user_id uuid not null references public.profiles, kind text not null check(kind in ('water','pet','spray')),
 day date not null, amount int not null check(amount between 1 and 3), reward boolean not null default true,
 at timestamptz not null default now()
);
create unique index water_once on public.care_actions(garden_id,day) where kind='water';
create index care_garden on public.care_actions(garden_id,at);
create table public.care_requests (
 id uuid primary key, garden_id uuid not null references public.gardens on delete cascade,
 user_id uuid not null references public.profiles, result jsonb not null, at timestamptz not null default now()
);
create table public.events (
 id uuid primary key default gen_random_uuid(), garden_id uuid not null references public.gardens on delete cascade,
 type text not null check(type in ('letter','butterfly','shooting_star','hug','heart','photo','poem','decoration','mystery','petals','weather')),
 title text not null check(length(trim(title)) between 1 and 120),
 body text not null check(length(trim(body)) between 1 and 12000),
 delivery text not null check(delivery in ('immediate','next_visit','scheduled','after_water')),
 status text not null check(status in ('draft','sent')), due_at timestamptz not null default now(),
 created_at timestamptz not null default now(), created_by uuid references public.profiles,
 payload jsonb not null default '{}' check(jsonb_typeof(payload)='object' and pg_column_size(payload)<8192),
 system_key text, unique(garden_id,system_key)
);
create index due_events on public.events(garden_id,status,due_at);
create table public.event_receipts (
 event_id uuid primary key references public.events on delete cascade,
 garden_id uuid not null references public.gardens on delete cascade,
 delivered_at timestamptz not null default now(), opened_at timestamptz, opened_by uuid references public.profiles,
 favorite boolean not null default false
);
create table public.messages (
 id uuid primary key, garden_id uuid not null references public.gardens on delete cascade,
 user_id uuid not null references public.profiles, type text not null check(type in ('heart','hug','reply','message','butterfly')),
 body text not null check(length(body) between 1 and 2000), event_id uuid references public.events,
 at timestamptz not null default now()
);
create table public.custom_phrases (
 id uuid primary key default gen_random_uuid(), garden_id uuid not null references public.gardens on delete cascade,
 category text not null check(category in ('morning','night','water','pet','spray','return','special','weather','gift','growth','idle','sky','missing')),
 text text not null check(length(trim(text)) between 1 and 500), created_at timestamptz not null default now()
);
create table public.special_dates (
 id uuid primary key default gen_random_uuid(), garden_id uuid not null references public.gardens on delete cascade,
 month int not null check(month between 1 and 12), day int not null check(day between 1 and 31),
 title text not null check(length(title) between 1 and 120), message text not null check(length(message) between 1 and 2000),
 check(to_char(make_date(2000,month,day),'MM-DD')=lpad(month::text,2,'0')||'-'||lpad(day::text,2,'0'))
);
create table public.collectibles (
 id text primary key, name text not null, slot text not null check(slot in ('pot','ornament')),
 min_days int not null default 0, min_water int, min_pets int
);
create table public.inventory (
 garden_id uuid references public.gardens on delete cascade, item_id text references public.collectibles,
 unlocked_at timestamptz not null default now(), primary key(garden_id,item_id)
);
create table public.equipped (
 garden_id uuid references public.gardens on delete cascade, slot text not null check(slot in ('pot','ornament')),
 item_id text not null references public.collectibles, primary key(garden_id,slot),
 foreign key(garden_id,item_id) references public.inventory(garden_id,item_id)
);
create table public.memories (
 garden_id uuid references public.gardens on delete cascade, key text not null,
 kind text not null check(kind in ('week','stage','poem')), at timestamptz not null default now(),
 progress numeric, stage int, week int, title text, body text, primary key(garden_id,key)
);
-- Only a revision counter is sent over Realtime. Future letters are never exposed.
create table public.garden_signals (
 garden_id uuid primary key references public.gardens on delete cascade, revision bigint not null default 0
);

create function public.bloom_role(p_garden uuid) returns text language sql stable security definer set search_path='' as $$
 select role from public.garden_members where garden_id=p_garden and user_id=auth.uid()
$$;
create function public.bloom_guard(p_garden uuid,p_admin boolean default false) returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or public.bloom_role(p_garden) is null then raise exception 'No tienes acceso a este jardín' using errcode='42501'; end if;
 if p_admin and public.bloom_role(p_garden)<>'admin' then raise exception 'Solo Ángel puede realizar esta acción' using errcode='42501'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_garden::text,0));
end $$;
create function public.bloom_signal(p_garden uuid) returns void language sql security definer set search_path='' as $$
 insert into public.garden_signals(garden_id,revision) values(p_garden,1) on conflict(garden_id) do update set revision=public.garden_signals.revision+1
$$;

create function public.bloom_tick(p_garden uuid,p_visit boolean default false,p_action text default null) returns void language plpgsql security definer set search_path='' as $$
declare
 d date := (now() at time zone 'America/New_York')::date;
 g public.gardens; cfg public.garden_settings; x record; elapsed int; duration int; pct numeric; w int;
 bugs_n int; water_n int; pet_n int;
begin
 select * into strict g from public.gardens where id=p_garden;
 select * into strict cfg from public.garden_settings where garden_id=p_garden;
 elapsed:=greatest(0,d-g.start_date); duration:=g.bloom_date-g.start_date; pct:=least(1,elapsed::numeric/duration);
 bugs_n:=case when (('x'||substr(md5(d::text||':bugs'),1,7))::bit(28)::int)::numeric/268435456 < cfg.insect_probability then 1+(('x'||substr(md5(d::text),1,6))::bit(24)::int)%3 else 0 end;
 insert into public.daily_history(garden_id,day,bugs) values(p_garden,d,bugs_n) on conflict do nothing;
 for x in select * from public.special_dates where garden_id=p_garden and month=extract(month from d) and day=extract(day from d) loop
  insert into public.events(garden_id,type,title,body,delivery,status,system_key) values(p_garden,'poem',x.title,x.message,'immediate','sent','date-'||x.id||'-'||d) on conflict(garden_id,system_key) do nothing;
 end loop;
 if d>=g.bloom_date then
  insert into public.events(garden_id,type,title,body,delivery,status,system_key,payload) values(p_garden,'letter','Hoy florecemos juntos',cfg.final_letter,'immediate','sent','final-bloom','{"final":true}') on conflict(garden_id,system_key) do nothing;
 end if;
 -- Eligibility uses the server clock; no open admin tab or browser timer is needed.
 if public.bloom_role(p_garden)='player' then
  insert into public.event_receipts(event_id,garden_id)
   select id,p_garden from public.events e where e.garden_id=p_garden and e.status='sent' and e.due_at<=now()
   and (e.delivery in ('immediate','scheduled') or (e.delivery='next_visit' and p_visit) or (e.delivery='after_water' and p_action='water'))
   on conflict do nothing;
 end if;
 for x in select ordinality-1 as stage,value::numeric as threshold from jsonb_array_elements_text(cfg.stage_thresholds) with ordinality loop
  if pct>=x.threshold then insert into public.memories(garden_id,key,kind,stage) values(p_garden,'stage-'||x.stage,'stage',x.stage) on conflict do nothing; end if;
 end loop;
 for w in 0..(elapsed/7) loop
  insert into public.memories(garden_id,key,kind,at,progress,week) values(p_garden,'week-'||w,'week',(g.start_date+w*7+time '12:00') at time zone 'America/New_York',least(1,(w*7)::numeric/duration),w) on conflict do nothing;
 end loop;
 select count(*) filter(where kind='water'),count(*) filter(where kind='pet') into water_n,pet_n from public.care_actions where garden_id=p_garden;
 insert into public.inventory(garden_id,item_id) select p_garden,id from public.collectibles where
  (min_water is null and min_pets is null and elapsed>=min_days) or (min_water is not null and (water_n>=min_water or elapsed>=min_days)) or (min_pets is not null and pet_n>=min_pets) on conflict do nothing;
 insert into public.equipped values(p_garden,'pot','terracotta'),(p_garden,'ornament','pebbles') on conflict do nothing;
end $$;

create function public.bloom_snapshot(p_garden uuid,p_visit boolean default false) returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
 perform public.bloom_guard(p_garden); perform public.bloom_tick(p_garden,p_visit);
 select jsonb_build_object(
  'version',1,'server_now',now(),
  'profile',jsonb_build_object('id',auth.uid(),'role',public.bloom_role(p_garden),'name',(select display_name from public.profiles where id=auth.uid())),
  'settings',(select jsonb_build_object('startDate',g.start_date,'bloomDate',g.bloom_date,'stageThresholds',s.stage_thresholds,'insectProbability',s.insect_probability,'finalLetter',case when public.bloom_role(p_garden)='admin' or (now() at time zone 'America/New_York')::date>=g.bloom_date then s.final_letter else null end) from public.gardens g join public.garden_settings s on s.garden_id=g.id where g.id=p_garden),
  'daily',coalesce((select jsonb_object_agg(day::text,to_jsonb(h)-'garden_id') from public.daily_history h where garden_id=p_garden),'{}'),
  'care',coalesce((select jsonb_agg(c order by at) from public.care_actions c where garden_id=p_garden),'[]'),
  'events',coalesce((select jsonb_agg(e order by created_at) from public.events e where garden_id=p_garden and (public.bloom_role(p_garden)='admin' or exists(select 1 from public.event_receipts r where r.event_id=e.id))),'[]'),
  'receipts',coalesce((select jsonb_object_agg(event_id::text,to_jsonb(r)-'garden_id') from public.event_receipts r where garden_id=p_garden),'{}'),
  'messages',coalesce((select jsonb_agg(m order by at) from public.messages m where garden_id=p_garden),'[]'),
  'phrases',coalesce((select jsonb_agg(p) from public.custom_phrases p where garden_id=p_garden),'[]'),
  'dates',coalesce((select jsonb_agg(d) from public.special_dates d where garden_id=p_garden),'[]'),
  'inventory',coalesce((select jsonb_agg(item_id) from public.inventory where garden_id=p_garden),'[]'),
  'equipped',coalesce((select jsonb_object_agg(slot,item_id) from public.equipped where garden_id=p_garden),'{}'),
  'memories',coalesce((select jsonb_agg(m order by at) from public.memories m where garden_id=p_garden),'[]')
 ) into result;
 return result;
end $$;

create function public.bloom_care(p_garden uuid,p_kind text,p_request uuid,p_day date default null) returns jsonb language plpgsql security definer set search_path='' as $$
declare d date:=(now() at time zone 'America/New_York')::date; h public.daily_history; res jsonb; n int:=0; old public.care_requests;
begin
 perform public.bloom_guard(p_garden);
 if public.bloom_role(p_garden)<>'player' then raise exception 'El cuidado pertenece a Chancho' using errcode='42501'; end if;
 if p_kind not in ('water','pet','spray') or p_kind is null then raise exception 'Acción inválida'; end if;
 select * into old from public.care_requests where id=p_request;
 if found then
  if old.user_id<>auth.uid() or old.garden_id<>p_garden then raise exception 'Solicitud inválida'; end if;
  return old.result;
 end if;
 if p_day is not null and p_day<>d then raise exception 'El día cambió. Actualiza el jardín antes de regar.'; end if;
 perform public.bloom_tick(p_garden);
 select * into h from public.daily_history where garden_id=p_garden and day=d for update;
 if p_kind='water' and not h.watered then update public.daily_history set watered=true where garden_id=p_garden and day=d; n:=1; end if;
 if p_kind='pet' and h.pets<20 then update public.daily_history set pets=pets+1 where garden_id=p_garden and day=d; n:=1; end if;
 if p_kind='spray' and h.cleared<h.bugs then n:=h.bugs-h.cleared; update public.daily_history set cleared=bugs where garden_id=p_garden and day=d; end if;
 if n>0 then insert into public.care_actions(id,garden_id,user_id,kind,day,amount) values(p_request,p_garden,auth.uid(),p_kind,d,n); end if;
 res:=jsonb_build_object('kind',p_kind,'reward',n>0,'amount',n,'day',d);
 insert into public.care_requests values(p_request,p_garden,auth.uid(),res,now());
 perform public.bloom_tick(p_garden,false,case when p_kind='water' and n>0 then 'water' else null end);
 if n>0 then perform public.bloom_signal(p_garden); end if;
 return res;
end $$;

create function public.bloom_save_event(p_garden uuid,p_event jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare eid uuid:=coalesce((p_event->>'id')::uuid,gen_random_uuid()); old public.events; path text; dur int;
begin
 perform public.bloom_guard(p_garden,true);
 select * into old from public.events where id=eid for update;
 if found and (old.garden_id<>p_garden or old.system_key is not null or exists(select 1 from public.event_receipts where event_id=eid)) then raise exception 'Este recuerdo ya fue entregado o pertenece al sistema'; end if;
 if p_event->>'status' not in ('draft','sent') then raise exception 'Estado inválido'; end if;
 path:=p_event->'payload'->>'image_path';
 if path is not null and (path not like p_garden::text||'/%' or path like '%..%') then raise exception 'Archivo inválido'; end if;
 dur:=coalesce((p_event->'payload'->>'duration')::int,8);
 if dur<3 or dur>60 then raise exception 'Duración entre 3 y 60 segundos'; end if;
 if p_event->>'type'='photo' and path is null then raise exception 'La fotografía necesita una imagen'; end if;
 if p_event->>'type'='weather' and coalesce(p_event->'payload'->>'weather','') not in ('rain','snow','wind','petals','rainbow','clear','fireflies') then raise exception 'Clima inválido'; end if;
 if p_event->>'type'='decoration' and not exists(select 1 from public.collectibles where id=p_event->'payload'->>'item') then raise exception 'Decoración inválida'; end if;
 insert into public.events(id,garden_id,type,title,body,delivery,status,due_at,created_by,payload)
 values(eid,p_garden,p_event->>'type',p_event->>'title',p_event->>'body',p_event->>'delivery',p_event->>'status',coalesce((p_event->>'due_at')::timestamptz,now()),auth.uid(),coalesce(p_event->'payload','{}'))
 on conflict(id) do update set type=excluded.type,title=excluded.title,body=excluded.body,delivery=excluded.delivery,status=excluded.status,due_at=excluded.due_at,payload=excluded.payload;
 perform public.bloom_signal(p_garden); return eid;
end $$;
create function public.bloom_delete_event(p_garden uuid,p_id uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 perform public.bloom_guard(p_garden,true);
 if exists(select 1 from public.event_receipts where event_id=p_id) then raise exception 'No se puede borrar un recuerdo entregado'; end if;
 delete from public.events where id=p_id and garden_id=p_garden and system_key is null;
 perform public.bloom_signal(p_garden);
end $$;
create function public.bloom_open_event(p_garden uuid,p_id uuid) returns void language plpgsql security definer set search_path='' as $$
declare e public.events;
begin
 perform public.bloom_guard(p_garden);
 if public.bloom_role(p_garden)<>'player' then raise exception 'Solo Chancho abre sus sorpresas'; end if;
 select ev.* into strict e from public.events ev join public.event_receipts r on r.event_id=ev.id where ev.id=p_id and ev.garden_id=p_garden;
 update public.event_receipts set opened_at=coalesce(opened_at,now()),opened_by=coalesce(opened_by,auth.uid()) where event_id=p_id;
 if e.type='decoration' then insert into public.inventory(garden_id,item_id) values(p_garden,e.payload->>'item') on conflict do nothing; end if;
 if e.type='butterfly' and e.payload->>'reward' is not null and exists(select 1 from public.collectibles where id=e.payload->>'reward') then insert into public.inventory(garden_id,item_id) values(p_garden,e.payload->>'reward') on conflict do nothing; end if;
 perform public.bloom_signal(p_garden);
end $$;
create function public.bloom_favorite(p_garden uuid,p_id uuid,p_value boolean) returns void language plpgsql security definer set search_path='' as $$
begin
 perform public.bloom_guard(p_garden);
 if public.bloom_role(p_garden)<>'player' then raise exception 'Solo Chancho elige favoritos'; end if;
 update public.event_receipts set favorite=p_value where event_id=p_id and garden_id=p_garden;
end $$;
create function public.bloom_send_message(p_garden uuid,p_id uuid,p_type text,p_body text,p_event uuid default null) returns void language plpgsql security definer set search_path='' as $$
begin
 perform public.bloom_guard(p_garden);
 if p_event is not null and not exists(select 1 from public.event_receipts where event_id=p_event and garden_id=p_garden and opened_at is not null) then raise exception 'Abre primero la carta'; end if;
 if exists(select 1 from public.messages where id=p_id and (garden_id<>p_garden or user_id<>auth.uid())) then raise exception 'Solicitud inválida'; end if;
 if (select count(*) from public.messages where user_id=auth.uid() and at>now()-interval '1 minute')>=20 then raise exception 'Espera un momentito para enviar más'; end if;
 insert into public.messages(id,garden_id,user_id,type,body,event_id) values(p_id,p_garden,auth.uid(),p_type,p_body,p_event) on conflict(id) do nothing;
 perform public.bloom_signal(p_garden);
end $$;
create function public.bloom_equip(p_garden uuid,p_item text) returns void language plpgsql security definer set search_path='' as $$
declare s text;
begin
 perform public.bloom_guard(p_garden);
 select c.slot into strict s from public.collectibles c join public.inventory i on i.item_id=c.id where i.garden_id=p_garden and c.id=p_item;
 insert into public.equipped values(p_garden,s,p_item) on conflict(garden_id,slot) do update set item_id=excluded.item_id;
 perform public.bloom_signal(p_garden);
end $$;
create function public.bloom_add_phrase(p_garden uuid,p_category text,p_text text) returns void language plpgsql security definer set search_path='' as $$
begin perform public.bloom_guard(p_garden,true); insert into public.custom_phrases(garden_id,category,text) values(p_garden,p_category,p_text); perform public.bloom_signal(p_garden); end $$;
create function public.bloom_add_date(p_garden uuid,p_month int,p_day int,p_title text,p_message text) returns void language plpgsql security definer set search_path='' as $$
begin perform public.bloom_guard(p_garden,true); insert into public.special_dates(garden_id,month,day,title,message) values(p_garden,p_month,p_day,p_title,p_message); end $$;
create function public.bloom_settings(p_garden uuid,p_letter text,p_probability numeric) returns void language plpgsql security definer set search_path='' as $$
begin
 perform public.bloom_guard(p_garden,true);
 update public.garden_settings set final_letter=p_letter,insect_probability=p_probability where garden_id=p_garden;
 update public.events set body=p_letter where garden_id=p_garden and system_key='final-bloom' and not exists(select 1 from public.event_receipts where event_id=events.id);
 perform public.bloom_signal(p_garden);
end $$;
create function public.bloom_discover(p_garden uuid,p_key text,p_title text,p_body text) returns void language plpgsql security definer set search_path='' as $$
begin
 perform public.bloom_guard(p_garden);
 if length(p_key)>80 or length(p_title)>120 or length(p_body)>2000 then raise exception 'Recuerdo demasiado largo'; end if;
 insert into public.memories(garden_id,key,kind,title,body) values(p_garden,'poem-'||p_key,'poem',p_title,p_body) on conflict do nothing;
end $$;

-- Private tables have no client mutations. RPCs validate identity and serialize writes.
do $$declare t text; begin
 foreach t in array array['profiles','gardens','garden_members','garden_settings','daily_history','care_actions','care_requests','events','event_receipts','messages','custom_phrases','special_dates','collectibles','inventory','equipped','memories','garden_signals'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from anon, authenticated',t);
 end loop;
end $$;
grant select on public.profiles,public.gardens,public.garden_members,public.garden_settings,public.daily_history,public.care_actions,public.events,public.event_receipts,public.messages,public.custom_phrases,public.special_dates,public.collectibles,public.inventory,public.equipped,public.memories,public.garden_signals to authenticated;
create policy profile_self on public.profiles for select to authenticated using(id=auth.uid());
create policy garden_member on public.gardens for select to authenticated using(public.bloom_role(id) is not null);
create policy own_membership on public.garden_members for select to authenticated using(user_id=auth.uid());
create policy settings_admin on public.garden_settings for select to authenticated using(public.bloom_role(garden_id)='admin');
create policy event_access on public.events for select to authenticated using(public.bloom_role(garden_id)='admin' or exists(select 1 from public.event_receipts r where r.event_id=id and public.bloom_role(r.garden_id) is not null));
create policy catalogue on public.collectibles for select to authenticated using(exists(select 1 from public.garden_members where user_id=auth.uid()));
do $$declare t text; begin
 foreach t in array array['daily_history','care_actions','event_receipts','messages','custom_phrases','special_dates','inventory','equipped','memories','garden_signals'] loop
  execute format('create policy member_read on public.%I for select to authenticated using(public.bloom_role(garden_id) is not null)',t);
 end loop;
end $$;
-- Definer helpers must NEVER be callable directly by browser users.
do $$declare f record; begin
 for f in select p.oid::regprocedure as signature from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname like 'bloom_%' loop
  execute format('revoke all on function %s from public, anon, authenticated',f.signature);
 end loop;
end $$;
grant execute on function public.bloom_role(uuid),public.bloom_snapshot(uuid,boolean),public.bloom_care(uuid,text,uuid,date),public.bloom_save_event(uuid,jsonb),public.bloom_delete_event(uuid,uuid),public.bloom_open_event(uuid,uuid),public.bloom_favorite(uuid,uuid,boolean),public.bloom_send_message(uuid,uuid,text,text,uuid),public.bloom_equip(uuid,text),public.bloom_add_phrase(uuid,text,text),public.bloom_add_date(uuid,int,int,text,text),public.bloom_settings(uuid,text,numeric),public.bloom_discover(uuid,text,text,text) to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('bloom-private','bloom-private',false,5242880,array['image/png','image/jpeg','image/webp']) on conflict(id) do nothing;
create policy bloom_upload on storage.objects for insert to authenticated with check(bucket_id='bloom-private' and exists(select 1 from public.garden_members m where m.user_id=auth.uid() and m.role='admin' and m.garden_id::text=split_part(name,'/',1)));
-- A player can sign/read ONLY attachments belonging to an already delivered event.
create policy bloom_private_read on storage.objects for select to authenticated using(bucket_id='bloom-private' and (
 exists(select 1 from public.garden_members m where m.user_id=auth.uid() and m.role='admin' and m.garden_id::text=split_part(name,'/',1))
 or exists(select 1 from public.events e join public.event_receipts r on r.event_id=e.id where e.payload->>'image_path'=name and public.bloom_role(e.garden_id)='player')
));
create policy bloom_private_delete on storage.objects for delete to authenticated using(bucket_id='bloom-private' and exists(select 1 from public.garden_members m where m.user_id=auth.uid() and m.role='admin' and m.garden_id::text=split_part(name,'/',1)));
do $$begin
 if exists(select 1 from pg_publication where pubname='supabase_realtime') and not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='garden_signals') then
  alter publication supabase_realtime add table public.garden_signals;
 end if;
end $$;
-- The optional dashboard event-trigger helper is never a browser RPC.
do $$begin
 if to_regprocedure('public.rls_auto_enable()') is not null then
  revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
 end if;
end $$;
commit;
