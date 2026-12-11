import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
globalThis.document={body:{dataset:{}},querySelectorAll:()=>[]};
let destination=null;
globalThis.location={replace:value=>{destination=value;}};
const {requireSession}=await import('../js/auth.js');
const {SupabaseAdapter}=await import('../js/supabase-client.js');

test('an unauthenticated visit to the refuge goes to login before role or private data reads',async()=>{
 destination=null;let reads=0;
 await assert.rejects(()=>requireSession({demo:false,user:async()=>null,membership:async()=>{reads++;}},true),{code:'ACCESS_DENIED'});
 assert.equal(destination,'login.html?next=admin');assert.equal(reads,0);
});
test('a player cannot enter the refuge even when the user object claims to be an administrator',async()=>{
 destination=null;
 await assert.rejects(()=>requireSession({demo:false,user:async()=>({id:'chancho',role:'admin',user_metadata:{role:'admin'}}),membership:async()=> 'player'},true),{code:'ACCESS_DENIED'});
 assert.equal(destination,'index.html');
});
test('only a server-confirmed garden administrator is admitted',async()=>{
 destination=null;const user={id:'rack'};
 assert.equal(await requireSession({demo:false,user:async()=>user,membership:async id=>{assert.equal(id,'rack');return 'admin';}},true),user);
 assert.equal(destination,null);
});
test('a membership request failure or absent membership cannot fall back to cached administrator access',async()=>{
 destination=null;
 await assert.rejects(()=>requireSession({demo:false,user:async()=>({id:'rack'}),membership:async()=>{throw new Error('Network unavailable');}},true),/Network unavailable/);
 await assert.rejects(()=>requireSession({demo:false,user:async()=>({id:'outsider'}),membership:async()=>null},true),{code:'ACCESS_DENIED'});
});
test('the adapter obtains membership from the current garden and propagates lookup failures',async()=>{
 let failed=false;const filters=[];
 const query={select(){return this;},eq(key,value){filters.push([key,value]);return this;},async maybeSingle(){return failed?{data:null,error:{message:'offline'}}:{data:{role:'player'},error:null};}};
 const adapter=new SupabaseAdapter({from(table){assert.equal(table,'garden_members');return query;}});
 assert.equal(await adapter.membership('chancho'),'player');assert.ok(filters.some(([key,value])=>key==='user_id'&&value==='chancho'));
 failed=true;await assert.rejects(()=>adapter.membership('chancho'),/comprobar tu acceso/);
});
test('the private refuge starts hidden and inert before JavaScript or authentication can finish',async()=>{
 const html=await readFile('admin.html','utf8');
 assert.match(html,/<div id="admin-shell" hidden inert>/);
 assert.ok(html.indexOf('id="admin-shell"')<html.indexOf('id="event-form"'));
 assert.match(await readFile('index.html','utf8'),/id="admin-link" hidden/);
});
