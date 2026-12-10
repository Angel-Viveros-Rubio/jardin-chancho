// Optional local PostgreSQL verification. No Supabase account or secrets needed.
// Install the test engine first: npm install --no-save @electric-sql/pglite
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
let PGlite;try{({PGlite}=await import('@electric-sql/pglite'));}catch{console.error('Falta el motor de pruebas. Ejecuta: npm install --no-save @electric-sql/pglite');process.exit(1);}
const db=new PGlite();
const g='b1000000-0000-4000-8000-000000000001',admin=randomUUID(),player=randomUUID(),outsider=randomUUID();
await db.exec(`
 create role anon; create role authenticated; create schema auth; create schema storage;
 create table auth.users(id uuid primary key,email text);
 create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
 grant usage on schema auth,storage to authenticated,anon;
 grant execute on function auth.uid() to authenticated,anon;
 create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text);
 alter table storage.objects enable row level security;
 grant select,insert,delete on storage.objects to authenticated;
`);
await db.exec(await readFile(new URL('../supabase/migrations/001_bloom.sql',import.meta.url),'utf8'));
await db.exec(await readFile(new URL('../supabase/seed.sql',import.meta.url),'utf8'));
await db.exec(`insert into auth.users values('${admin}','admin@test.invalid'),('${player}','player@test.invalid'),('${outsider}','outsider@test.invalid');insert into public.profiles values('${admin}','Ángel'),('${player}','Chancho'),('${outsider}','Otro');insert into public.garden_members values('${g}','${admin}','admin'),('${g}','${player}','player');`);
const cases=[];
async function asUser(id,fn){await db.exec(`set role authenticated;set request.jwt.claim.sub='${id}';`);try{return await fn();}finally{await db.exec('reset role');}}
async function rpc(name,args=[]){return (await db.query(`select public.bloom_${name}(${args.map((_,i)=>'$'+(i+1)).join(',')}) as value`,args)).rows[0]?.value;}
async function check(name,fn){await fn();cases.push(name);console.log('PASS',name);}
try{
await check('schema + seed execute in a real PostgreSQL engine',async()=>assert.ok((await db.query("select count(*)::int n from pg_tables where schemaname='public'")).rows[0].n>=17));
await check('every private table uses RLS',async()=>assert.equal((await db.query("select count(*)::int n from pg_tables where schemaname='public' and not rowsecurity")).rows[0].n,0));
await check('outsider and anon cannot read snapshots',async()=>{await asUser(outsider,()=>assert.rejects(()=>rpc('snapshot',[g,false]),/No tienes acceso/));await db.exec('set role anon');await assert.rejects(()=>rpc('snapshot',[g,false]),/permission denied/);await db.exec('reset role');});
await check('player cannot call admin functions or mutate own role',async()=>{await asUser(player,async()=>{await assert.rejects(()=>rpc('add_phrase',[g,'water','una frase']),/Solo Ángel/);await assert.rejects(()=>db.query("update public.garden_members set role='admin' where user_id=$1",[player]),/permission denied/);await assert.rejects(()=>rpc('tick',[g,true,null]),/permission denied/);});});
let now,day;
await check('watering deduplicates requests and distinct same-day requests',async()=>{await asUser(player,async()=>{const s=await rpc('snapshot',[g,true]);now=s.server_now;day=new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York'}).format(new Date(now));const id=randomUUID();const a=await rpc('care',[g,'water',id,day]);assert.equal(a.reward,true);assert.deepEqual(a,await rpc('care',[g,'water',id,day]));assert.equal((await rpc('care',[g,'water',randomUUID(),day])).reward,false);assert.equal((await db.query("select count(*)::int n from public.care_actions where kind='water'")).rows[0].n,1);});});
await check('twenty pet rewards and persistent spray are enforced in SQL',async()=>{await asUser(player,async()=>{for(let i=0;i<25;i++)await rpc('care',[g,'pet',randomUUID(),day]);assert.equal((await db.query("select count(*)::int n from public.care_actions where kind='pet'")).rows[0].n,20);await rpc('care',[g,'spray',randomUUID(),day]);const after=await rpc('care',[g,'spray',randomUUID(),day]);assert.equal(after.reward,false);});});
let eventId;
await check('future letter cannot be read through snapshot, direct table or Storage',async()=>{eventId=await asUser(admin,()=>rpc('save_event',[g,{type:'letter',title:'Secreto futuro',body:'No leer todavía',status:'sent',delivery:'scheduled',due_at:'2099-01-01T17:00:00Z',payload:{image_path:g+'/future.png'}}]));await db.query('insert into storage.objects(bucket_id,name) values($1,$2)',['bloom-private',g+'/future.png']);await asUser(player,async()=>{assert.equal((await db.query('select * from public.events where id=$1',[eventId])).rows.length,0);assert.equal((await rpc('snapshot',[g,true])).events.some(e=>e.id===eventId),false);assert.equal((await db.query('select * from storage.objects')).rows.length,0);});});
await check('due letter is delivered once and retains unread state after repeated visits',async()=>{await db.query('update public.events set due_at=now()-interval \'1 second\' where id=$1',[eventId]);await asUser(player,async()=>{const a=await rpc('snapshot',[g,true]);assert.equal(a.events.some(e=>e.id===eventId),true);const b=await rpc('snapshot',[g,true]);assert.equal(a.receipts[eventId].delivered_at,b.receipts[eventId].delivered_at);assert.equal(b.receipts[eventId].opened_at,null);assert.equal((await db.query('select * from storage.objects')).rows.length,1);});});
await check('opening is idempotent; player favorite/reply work; sender cannot edit delivered letter',async()=>{await asUser(player,async()=>{await rpc('open_event',[g,eventId]);const first=(await rpc('snapshot',[g,false])).receipts[eventId].opened_at;await rpc('open_event',[g,eventId]);assert.equal((await rpc('snapshot',[g,false])).receipts[eventId].opened_at,first);await rpc('favorite',[g,eventId,true]);await rpc('send_message',[g,randomUUID(),'reply','Te quiero',eventId]);});await asUser(admin,()=>assert.rejects(()=>rpc('delete_event',[g,eventId]),/recuerdo entregado/));});
await check('drafts, next-visit and after-water respect server triggers',async()=>{const make=(delivery,status='sent')=>asUser(admin,()=>rpc('save_event',[g,{type:'letter',title:delivery,body:'Un cariño',status,delivery,due_at:now,payload:{}}]));const draft=await make('immediate','draft'),visit=await make('next_visit'),water=await make('after_water');await asUser(player,async()=>{let s=await rpc('snapshot',[g,false]);assert.ok(!s.receipts[draft]&&!s.receipts[visit]&&!s.receipts[water]);s=await rpc('snapshot',[g,true]);assert.ok(s.receipts[visit]&&!s.receipts[water]);});await db.query('delete from public.care_requests where garden_id=$1',[g]);await db.query("delete from public.care_actions where garden_id=$1 and kind='water'",[g]);await db.query('update public.daily_history set watered=false where garden_id=$1',[g]);await asUser(player,async()=>{await rpc('care',[g,'water',randomUUID(),day]);assert.ok((await rpc('snapshot',[g,false])).receipts[water]);});});
await check('final bloom event survives repeat visits and full-growth snapshots',async()=>{await db.query("update public.gardens set start_date=current_date-300,bloom_date=current_date-1 where id=$1",[g]);await asUser(player,async()=>{let s=await rpc('snapshot',[g,true]);assert.equal(s.events.filter(e=>e.system_key==='final-bloom').length,1);s=await rpc('snapshot',[g,true]);assert.equal(s.events.filter(e=>e.system_key==='final-bloom').length,1);});});
console.log(`\n${cases.length} comprobaciones PostgreSQL superadas. Realtime y Auth HTTP requieren Supabase real.`);
}finally{await db.close();}
