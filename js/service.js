import {CONFIG} from './config.js';
import {DemoAdapter} from './demo-adapter.js';
import {storage} from './storage.js';
import {dayKey} from './time.js';
export async function connect(){
 const explicit=new URLSearchParams(location.search).get('demo')==='1';
 const configured=!!(CONFIG.supabaseUrl&&CONFIG.supabasePublishableKey);
 if(explicit||(!configured&&CONFIG.demoWhenUnconfigured))return new DemoAdapter();
 if(!configured)throw new Error('Falta configurar Supabase en js/config.js.');
 const {createClient,SupabaseAdapter}=await import('./supabase-client.js');return new SupabaseAdapter(await createClient());
}
// Pending care keeps the original Virginia day and UUID. Expired care is discarded,
// never applied to a different day. Only confirmed snapshots change shared counters.
export class GardenService {
 constructor(adapter,onStatus=()=>{}){this.adapter=adapter;this.onStatus=onStatus;this.state=null;this.refreshing=null;this.flushing=false;this.userId=null;}
 async load(visit=false){
  if(this.refreshing)return this.refreshing;
  this.refreshing=(async()=>{try{
   const state=await this.adapter.snapshot(visit);this.state=state;this.userId=state.profile.id;
   if(!this.adapter.demo)storage.set(`bloom:cache:${this.userId}`,state);
   this.onStatus(this.adapter.demo?'demo':'connected');return state;
  }catch(e){
   if(!this.state&&!this.adapter.demo){const u=await this.adapter.user();if(u){this.userId=u.id;this.state=storage.get(`bloom:cache:${u.id}`);}}
   this.onStatus('offline');if(this.state)return this.state;throw e;
  }finally{this.refreshing=null;}})();return this.refreshing;
 }
 queueKey(){return `bloom:queue:${this.adapter.demo?'demo':this.userId}`;}
 async care(kind){const id=crypto.randomUUID(),day=dayKey(this.adapter.now());try{const r=await this.adapter.care(kind,id,day);await this.load();return r;}catch(e){
  if(!this.isNetwork(e))throw e;
  const q=storage.get(this.queueKey(),[]);if(q.length>=100)throw new Error('Hay muchas acciones pendientes. Reconecta para guardarlas.');q.push({id,kind,day});storage.set(this.queueKey(),q);this.onStatus('offline');return {pending:true};
 }}
 isNetwork(e){if(e.code&&!['NETWORK_ERROR','ECONNRESET','ENOTFOUND'].includes(e.code))return false;return globalThis.navigator?.onLine===false||e instanceof TypeError||/fetch|network|connection|sin conexión/i.test(e.message);}
 async message(type,body,eventId=null){const id=crypto.randomUUID();try{await this.adapter.message(type,body,id,eventId);await this.load();}catch(e){if(!this.isNetwork(e))throw e;const q=storage.get(this.queueKey(),[]);if(q.length>=100)throw new Error('Reconecta para enviar más mensajes.');q.push({id,message:true,type,body,eventId});storage.set(this.queueKey(),q);throw new Error('Tu mensaje está guardado aquí y se enviará al reconectar.');}}
 async flush(){if(this.flushing||!this.userId)return false;this.flushing=true;let changed=false;try{
  const q=storage.get(this.queueKey(),[]),day=dayKey(this.adapter.now());
  while(q.length){const item=q[0];if(item.message)await this.adapter.message(item.type,item.body,item.id,item.eventId);else if(item.day===day)await this.adapter.care(item.kind,item.id,item.day);q.shift();changed=true;storage.set(this.queueKey(),q);}return changed;
 }finally{this.flushing=false;}}
}
