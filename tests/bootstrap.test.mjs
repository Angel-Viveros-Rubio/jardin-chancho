import test from 'node:test';import assert from 'node:assert/strict';
import {bootstrapVisuals} from '../js/bootstrap.js';
import {renderClocks} from '../js/clocks.js';
import {DemoAdapter} from '../js/demo-adapter.js';

test('clocks, growth and visible scene initialize synchronously with no backend or fetch',()=>{
 let calls=0,frames=0,cancelled=false,callback;let date=new Date('2026-12-10T17:00Z');
 const runtime=bootstrapVisuals({canvas:{},now:()=>date,clock:()=>calls++,makeScene:()=>({update(s){this.state=s;frames++;},close(){}}),repeat(fn){callback=fn;return 12;},cancel(id){assert.equal(id,12);cancelled=true;}});
 assert.equal(calls,1);assert.equal(frames,1);assert.equal(runtime.state.care.length,0);date=new Date('2026-12-11T17:00Z');callback();assert.equal(calls,2);runtime.close();assert.equal(cancelled,true);
});
test('a canvas initialization failure does not prevent the two clocks from ticking',()=>{
 let clocks=0,errors=0,callback;const runtime=bootstrapVisuals({clock:()=>clocks++,makeScene(){throw new Error('Canvas unavailable');},onError:()=>errors++,repeat(fn){callback=fn;return 1;},cancel(){}});callback();assert.equal(clocks,2);assert.equal(errors,1);runtime.close();
});
test('actual clock renderer handles both named zones through winter and summer',()=>{
 const makeNode=()=>({textContent:'',classList:{add(){}},setAttribute(){},append(){},replaceChildren(){}});
 const roots={};for(const id of ['angel','chancho']){const nodes={'.clock-symbol':makeNode(),time:makeNode(),'.clock-date':makeNode()};roots['#clock-'+id]={querySelector:s=>nodes[s],nodes};}
 globalThis.document={querySelector:s=>roots[s],createElementNS:()=>makeNode()};
 renderClocks(new Date('2026-12-10T21:00Z'));assert.equal(roots['#clock-angel'].nodes.time.textContent,'15:00');assert.equal(roots['#clock-chancho'].nodes.time.textContent,'16:00');
 renderClocks(new Date('2027-07-01T21:00Z'));assert.equal(roots['#clock-angel'].nodes.time.textContent,'15:00');assert.equal(roots['#clock-chancho'].nodes.time.textContent,'17:00');
});
test('storage or BroadcastChannel restrictions leave an explicitly volatile demo usable',async()=>{
 const originalChannel=globalThis.BroadcastChannel;globalThis.BroadcastChannel=class{constructor(){throw new DOMException('Blocked','SecurityError');}};
 globalThis.localStorage={getItem(){throw new Error('blocked');},setItem(){throw new Error('blocked');},removeItem(){throw new Error('blocked');}};globalThis.sessionStorage={getItem(){throw new Error('blocked');},setItem(){throw new Error('blocked');},removeItem(){throw new Error('blocked');}};
 try{const demo=new DemoAdapter();demo.setTime('2026-12-10T17:00Z');await demo.login('','','player');const a=await demo.snapshot(true);assert.equal(demo.volatile,true);assert.equal(a.profile.role,'player');await demo.care('water',crypto.randomUUID(),'2026-12-10');const b=await demo.snapshot();assert.equal(b.daily['2026-12-10'].watered,true);assert.equal(b.care.filter(c=>c.kind==='water').length,1);demo.close();}finally{globalThis.BroadcastChannel=originalChannel;}
});
