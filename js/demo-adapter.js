import {CONFIG} from './config.js';
import {initialState,tick,applyCare,validateEvent} from './core.js';
import {storage} from './storage.js';
import {dayKey} from './time.js';
const KEY='bloom:demo:v1';
let serial=Promise.resolve();
export class DemoAdapter {
 constructor(){this.demo=true;this.offline=false;this.listeners=new Set();this.channel=null;try{if(typeof BroadcastChannel!=='undefined')this.channel=new BroadcastChannel('bloom-demo');}catch{}this.channel?.addEventListener('message',()=>this.emit());this.onStorage=e=>{if(e.key===KEY)this.emit();};globalThis.addEventListener?.('storage',this.onStorage);this.simulated=null;}
 get role(){try{return this.localRole??sessionStorage.getItem('bloom:demo-role')??'player';}catch{return this.localRole??'player';}}
 now(){return this.simulated?new Date(this.simulated):new Date();}
 setTime(iso){this.simulated=iso||null;this.emit();}
 async user(){return {id:`demo-${this.role}`,role:this.role,name:this.role==='admin'?'Rack':'Chancho'};}
 async login(_email,_password,role='player'){this.localRole=role;try{sessionStorage.setItem('bloom:demo-role',role);}catch{}return this.user();}
 async logout(){this.localRole=null;try{sessionStorage.removeItem('bloom:demo-role');}catch{}}
 subscribe(fn){this.listeners.add(fn);return()=>this.listeners.delete(fn);}
 emit(){for(const fn of this.listeners)fn();}
 async transaction(fn,{broadcast=true}={}){
  if(this.offline)throw new TypeError('Demo sin conexión. Reconecta desde el laboratorio.');
  const run=async()=>{const s=(this.volatile?this.memory:storage.get(KEY))??initialState(this.now());const result=await fn(s);try{storage.set(KEY,s);}catch{this.volatile=true;this.memory=s;}if(broadcast)this.channel?.postMessage('changed');return result;};
  if(globalThis.navigator?.locks){try{return await navigator.locks.request(KEY,run);}catch(e){if(e.name!=='SecurityError')throw e;}}
  const p=serial.then(run);serial=p.catch(()=>{});return p;
 }
 async snapshot(visit=false){return this.transaction(async s=>{tick(s,this.now(),{visit:this.role==='player'&&visit});const copy=structuredClone(s);copy.profile=await this.user();if(this.role!=='admin'){copy.events=copy.events.filter(e=>copy.receipts[e.id]);if(!copy.events.some(e=>e.payload?.final))copy.settings.finalLetter=null;}return copy;},{broadcast:false});}
 async care(kind,id,day){if(this.role!=='player')throw new Error('El cuidado pertenece a Chancho.');if(day&&day!==dayKey(this.now()))throw new Error('El día cambió. Actualiza el jardín.');return this.transaction(s=>applyCare(s,kind,id,this.now()));}
 async saveEvent(event){if(this.role!=='admin')throw new Error('Solo Rack puede preparar sorpresas.');validateEvent(event);return this.transaction(s=>{const old=s.events.find(e=>e.id===event.id);if(old&&s.receipts[old.id])throw new Error('Este recuerdo ya fue entregado.');const e={...event,id:event.id||crypto.randomUUID(),created_at:old?.created_at??this.now().toISOString()};s.events=s.events.filter(x=>x.id!==e.id);s.events.push(e);return e.id;});}
 async deleteEvent(id){if(this.role!=='admin')throw new Error('Acceso reservado para Rack.');return this.transaction(s=>{if(s.receipts[id])throw new Error('El recuerdo ya fue entregado.');s.events=s.events.filter(e=>e.id!==id);});}
 async openEvent(id){if(this.role!=='player')throw new Error('Solo Chancho abre sus sorpresas.');return this.transaction(s=>{const r=s.receipts[id];if(!r)throw new Error('Aún no llega esa sorpresa.');r.opened_at??=this.now().toISOString();const e=s.events.find(e=>e.id===id);const item=e.type==='decoration'?e.payload.item:e.payload?.reward;if(item&&!s.inventory.includes(item))s.inventory.push(item);});}
 async favorite(id,value){return this.transaction(s=>{if(s.receipts[id])s.receipts[id].favorite=value;});}
 async message(type,body,id,eventId=null){if(body.length>2000||!body.trim())throw new Error('Escribe de 1 a 2000 caracteres.');return this.transaction(s=>{if(!s.messages.some(m=>m.id===id))s.messages.push({id,type,body,event_id:eventId,user_id:`demo-${this.role}`,at:this.now().toISOString()});});}
 async equip(item){return this.transaction(async s=>{const catalog=await(await fetch('data/decorations.json')).json();const c=catalog.find(c=>c.id===item);if(!c||!s.inventory.includes(item))throw new Error('Todavía no tienes esa decoración.');s.equipped[c.slot]=item;});}
 async addPhrase(category,text){if(this.role!=='admin')throw new Error('Acceso reservado.');return this.transaction(s=>s.phrases.push({id:crypto.randomUUID(),category,text}));}
 async addDate(month,day,title,message){if(this.role!=='admin')throw new Error('Acceso reservado.');const d=new Date(Date.UTC(2000,month-1,day));if(d.getUTCMonth()!==month-1||d.getUTCDate()!==day)throw new Error('La fecha no existe.');return this.transaction(s=>s.dates.push({id:crypto.randomUUID(),month,day,title,message}));}
 async settings(letter,probability){if(this.role!=='admin')throw new Error('Acceso reservado.');return this.transaction(s=>{s.settings.finalLetter=letter;s.settings.insectProbability=probability;});}
 async discover(key,title,body){return this.transaction(s=>{if(!s.memories.some(m=>m.key===`poem-${key}`))s.memories.push({key:`poem-${key}`,kind:'poem',title,body,at:this.now().toISOString()});});}
 async upload(file){if(this.role!=='admin')throw new Error('Acceso reservado.');if(file.size>1500000)throw new Error('En la demo, usa una imagen de hasta 1.5 MB. En Supabase el límite es 5 MB.');return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file);});}
 async imageURL(path){return path;}
 async reset(){this.memory=null;try{storage.remove(KEY);}catch{}this.simulated=null;this.emit();this.channel?.postMessage('changed');}
 async simulateGift(type){return this.transaction(s=>{const now=this.now().toISOString();s.events.push({id:crypto.randomUUID(),type,title:type==='butterfly'?'Lunita trajo un abrazo':'Una cartita de prueba',body:'Mi Chancho, esta es una sorpresa de demostración. Aquí podemos probar cómo llegará mi cariño a tu ventana.',status:'sent',delivery:'immediate',due_at:now,created_at:now,payload:{color:'#d996ac',wings:'round',butterfly_name:type==='butterfly'?'Lunita':undefined,duration:5}});tick(s,this.now(),{visit:true});});}
 async simulatePlantStory(){return this.transaction(s=>{const now=this.now().toISOString();s.events.push({id:crypto.randomUUID(),type:'letter',title:'Una historia de prueba',body:'Mi Chancho:\n\nEsta es una **carta de demostración** para probar la sorpresa de tu plantita.\n\n*La historia real se guarda en el jardín privado.*\n\n**Tu Rack**',status:'sent',delivery:'next_visit',due_at:now,created_at:now,payload:{presentation:'chapter',envelope:'rose',plant_intro:['Muchas gracias por cuidarme ya un mes.','No sabes cómo te lo agradezco.','Tengo algo para ti.']}});tick(s,this.now(),{visit:true});});}
 async simulateBugs(){return this.transaction(s=>{tick(s,this.now());const d=s.daily[dayKey(this.now())];if(d){d.bugs=3;d.cleared=0;}});}
 close(){this.channel?.close();globalThis.removeEventListener?.('storage',this.onStorage);}
}
