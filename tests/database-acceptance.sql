-- Run after migration + seed. All synthetic accounts and garden data roll back.
-- No passwords, sessions, emails to real people, or production-garden changes.
begin;
do $$begin
 assert (select count(*)=17 from pg_tables where schemaname='public'), 'Expected 17 Bloom tables';
 assert not exists(select 1 from pg_tables where schemaname='public' and not rowsecurity), 'RLS missing';
 assert (select not public from storage.buckets where id='bloom-private'), 'Bucket must be private';
 assert exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='garden_signals'), 'Realtime signal missing';
end $$;
insert into auth.users(id,email) values
 ('be100000-0000-4000-8000-000000000001','bloom-admin@example.invalid'),
 ('be100000-0000-4000-8000-000000000002','bloom-player@example.invalid'),
 ('be100000-0000-4000-8000-000000000003','bloom-outsider@example.invalid');
insert into public.profiles values
 ('be100000-0000-4000-8000-000000000001','Test admin'),
 ('be100000-0000-4000-8000-000000000002','Test player'),
 ('be100000-0000-4000-8000-000000000003','Test outsider');
insert into public.gardens(id,start_date,bloom_date) values
 ('be200000-0000-4000-8000-000000000001',(now() at time zone 'America/New_York')::date-7,(now() at time zone 'America/New_York')::date+295);
insert into public.garden_settings(garden_id) values('be200000-0000-4000-8000-000000000001');
insert into public.garden_signals(garden_id) values('be200000-0000-4000-8000-000000000001');
insert into public.garden_members values
 ('be200000-0000-4000-8000-000000000001','be100000-0000-4000-8000-000000000001','admin'),
 ('be200000-0000-4000-8000-000000000001','be100000-0000-4000-8000-000000000002','player');
insert into storage.objects(bucket_id,name) values('bloom-private','be200000-0000-4000-8000-000000000001/future.png');

set local role anon;
do $$begin
 begin
  perform public.bloom_snapshot('be200000-0000-4000-8000-000000000001',false);
  raise exception 'Anonymous snapshot accepted';
 exception when insufficient_privilege then null; end;
end $$;
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub','be100000-0000-4000-8000-000000000003',true);
do $$begin
 begin
  perform public.bloom_snapshot('be200000-0000-4000-8000-000000000001',false);
  raise exception 'Outsider snapshot accepted';
 exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','be100000-0000-4000-8000-000000000001',true);
do $$declare k text; n int:=0; begin
 foreach k in array array['scheduled','immediate','next_visit','after_water'] loop
  n:=n+1;
  perform public.bloom_save_event('be200000-0000-4000-8000-000000000001',jsonb_build_object(
   'id','be300000-0000-4000-8000-'||lpad(n::text,12,'0'),'type','letter','title',k,'body','Synthetic test only',
   'status',case when k='immediate' then 'draft' else 'sent' end,'delivery',k,
   'due_at',case when k='scheduled' then now()+interval '1 day' else now()-interval '1 second' end,
   'payload',case when k='scheduled' then '{"image_path":"be200000-0000-4000-8000-000000000001/future.png"}'::jsonb else '{}'::jsonb end));
 end loop;
end $$;
select set_config('request.jwt.claim.sub','be100000-0000-4000-8000-000000000002',true);
do $$declare s jsonb; a jsonb; b jsonb; first_open timestamptz; d date:=(now() at time zone 'America/New_York')::date; begin
 begin
  perform public.bloom_add_phrase('be200000-0000-4000-8000-000000000001','water','test');
  raise exception 'Player accepted by admin RPC';
 exception when insufficient_privilege then null; end;
 begin
  update public.garden_members set role='admin' where user_id=auth.uid();
  raise exception 'Player could modify membership';
 exception when insufficient_privilege then null; end;
 begin
  perform public.bloom_tick('be200000-0000-4000-8000-000000000001',true,null);
  raise exception 'Player could invoke private helper';
 exception when insufficient_privilege then null; end;
 s:=public.bloom_snapshot('be200000-0000-4000-8000-000000000001',false);
 assert jsonb_array_length(s->'events')=0, 'Premature or draft delivery';
 assert s->'settings'->>'finalLetter' is null, 'Final letter leaked';
 assert not exists(select 1 from public.events where id='be300000-0000-4000-8000-000000000001'), 'Future event readable';
 assert not exists(select 1 from storage.objects where name='be200000-0000-4000-8000-000000000001/future.png'), 'Future attachment readable';
 s:=public.bloom_snapshot('be200000-0000-4000-8000-000000000001',true);
 assert jsonb_array_length(s->'events')=1, 'Next-visit delivery failed';
 assert s->'receipts' ? 'be300000-0000-4000-8000-000000000003', 'Next-visit receipt missing';
 a:=public.bloom_care('be200000-0000-4000-8000-000000000001','water','be400000-0000-4000-8000-000000000001',d);
 b:=public.bloom_care('be200000-0000-4000-8000-000000000001','water','be400000-0000-4000-8000-000000000001',d);
 assert a=b and (a->>'reward')::boolean, 'Request deduplication failed';
 b:=public.bloom_care('be200000-0000-4000-8000-000000000001','water','be400000-0000-4000-8000-000000000002',d);
 assert not (b->>'reward')::boolean, 'Same-day watering rewarded twice';
 assert (select count(*)=1 from public.care_actions where garden_id='be200000-0000-4000-8000-000000000001' and kind='water'), 'Duplicate water action';
 s:=public.bloom_snapshot('be200000-0000-4000-8000-000000000001',false);
 assert s->'receipts' ? 'be300000-0000-4000-8000-000000000004', 'After-water delivery missing';
 for i in 1..25 loop
  perform public.bloom_care('be200000-0000-4000-8000-000000000001','pet',gen_random_uuid(),d);
 end loop;
 assert (select count(*)=20 from public.care_actions where garden_id='be200000-0000-4000-8000-000000000001' and kind='pet'), 'Pet cap failed';
 perform public.bloom_care('be200000-0000-4000-8000-000000000001','spray',gen_random_uuid(),d);
 a:=public.bloom_care('be200000-0000-4000-8000-000000000001','spray',gen_random_uuid(),d);
 assert not (a->>'reward')::boolean, 'Spray rewarded twice';
 begin
  perform public.bloom_care('be200000-0000-4000-8000-000000000001','water',gen_random_uuid(),d-1);
  raise exception 'Expired care accepted';
 exception when raise_exception then
  if sqlerrm='Expired care accepted' then raise; end if;
 end;
end $$;
reset role;
update public.events set due_at=now()-interval '1 second' where id='be300000-0000-4000-8000-000000000001';
set local role authenticated;
select set_config('request.jwt.claim.sub','be100000-0000-4000-8000-000000000002',true);
do $$declare a jsonb; b jsonb; opened text; begin
 a:=public.bloom_snapshot('be200000-0000-4000-8000-000000000001',true);
 b:=public.bloom_snapshot('be200000-0000-4000-8000-000000000001',true);
 assert a->'receipts'->'be300000-0000-4000-8000-000000000001'=b->'receipts'->'be300000-0000-4000-8000-000000000001', 'Delivery duplicated';
 assert exists(select 1 from storage.objects where name='be200000-0000-4000-8000-000000000001/future.png'), 'Delivered attachment inaccessible';
 perform public.bloom_open_event('be200000-0000-4000-8000-000000000001','be300000-0000-4000-8000-000000000001');
 a:=public.bloom_snapshot('be200000-0000-4000-8000-000000000001',false);
 opened:=a->'receipts'->'be300000-0000-4000-8000-000000000001'->>'opened_at';
 perform public.bloom_open_event('be200000-0000-4000-8000-000000000001','be300000-0000-4000-8000-000000000001');
 b:=public.bloom_snapshot('be200000-0000-4000-8000-000000000001',false);
 assert opened is not null and opened=b->'receipts'->'be300000-0000-4000-8000-000000000001'->>'opened_at', 'Opening not idempotent';
 perform public.bloom_favorite('be200000-0000-4000-8000-000000000001','be300000-0000-4000-8000-000000000001',true);
 perform public.bloom_send_message('be200000-0000-4000-8000-000000000001','be500000-0000-4000-8000-000000000001','reply','Test reply','be300000-0000-4000-8000-000000000001');
 perform public.bloom_send_message('be200000-0000-4000-8000-000000000001','be500000-0000-4000-8000-000000000001','reply','Test reply','be300000-0000-4000-8000-000000000001');
 assert (select count(*)=1 from public.messages where id='be500000-0000-4000-8000-000000000001'), 'Reply duplicated';
end $$;
select set_config('request.jwt.claim.sub','be100000-0000-4000-8000-000000000001',true);
do $$begin
 begin
  perform public.bloom_delete_event('be200000-0000-4000-8000-000000000001','be300000-0000-4000-8000-000000000001');
  raise exception 'Delivered letter deleted';
 exception when raise_exception then
  if sqlerrm='Delivered letter deleted' then raise; end if;
 end;
end $$;
reset role;
update public.gardens set start_date=current_date-300,bloom_date=current_date-1 where id='be200000-0000-4000-8000-000000000001';
set local role authenticated;
select set_config('request.jwt.claim.sub','be100000-0000-4000-8000-000000000002',true);
do $$declare a jsonb; b jsonb; begin
 a:=public.bloom_snapshot('be200000-0000-4000-8000-000000000001',true);
 b:=public.bloom_snapshot('be200000-0000-4000-8000-000000000001',true);
 assert (select count(*)=1 from jsonb_array_elements(a->'events') e where e->>'system_key'='final-bloom'), 'Final letter missing';
 assert (select count(*)=1 from jsonb_array_elements(b->'events') e where e->>'system_key'='final-bloom'), 'Final letter duplicated';
end $$;
reset role;
rollback;
select 'PASS: RLS, anonymous and outsider denial, admin isolation, private future letters and Storage, visit and watering triggers, care caps and deduplication, expiry, opening, reply, final bloom; all synthetic data rolled back' as result;
