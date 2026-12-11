import {bootstrapVisuals} from './bootstrap.js';
import {dayKey} from './time.js';
import {connect,GardenService} from './service.js';
import {requireSession} from './auth.js';
import {EVENT_TYPES} from './config.js';
import {summary,validateEvent} from './core.js';
import {growthAt} from './growth.js';
import {CATEGORIES} from './dialogues.js';
import {dateLabel,virginiaToISO,partsAt} from './time.js';
import {showEvent} from './letters.js';
import {openInventory} from './inventory.js';
import {$,el,button,toast,hydrateIcons,modeLink,fail} from './ui.js';
hydrateIcons();
let adapter,service,state,preview,editingImage=null,loading=false,authorizedId=null,accessLost=false,initialized=false,unwatch=()=>{};
const form=$('#event-form');
function hideRefuge(message='Comprobando tu acceso…'){
 $('#admin-shell').hidden=true;$('#admin-shell').inert=true;$('#admin-access').hidden=false;$('#admin-access-message').textContent=message;
}
function loseAccess(){accessLost=true;hideRefuge('La cuenta cambió. Volviendo al jardín…');state=null;service&&(service.state=null);preview?.close();location.replace('index.html');}
function status(s){$('#connection').textContent={demo:'Demo · solo este navegador',connected:'Refugio sincronizado',live:'Conectado · tiempo real',polling:'Comprobando novedades',offline:'Sin conexión · los envíos necesitan conexión'}[s]??s;}
async function refresh(){if(loading||accessLost)return;loading=true;try{
 if(!adapter.demo){const current=await requireSession(adapter,true);if(accessLost)return;if(current.id!==authorizedId){loseAccess();return;}}
 const next=await service.load();if(accessLost)return;
 if(next.profile.role!=='admin'||next.profile.id!==authorizedId){loseAccess();return;}
 state=next;$('#admin-content').hidden=false;render();
 if(initialized){$('#admin-access').hidden=true;$('#admin-shell').inert=false;$('#admin-shell').hidden=false;}
}catch(error){hideRefuge(error.message);throw error;}finally{loading=false;}}
function render(){
 preview.setState(state,()=>adapter.now());
 const s=summary(state,adapter.now()),g=growthAt(adapter.now(),state.settings);const stats=$('#admin-stats');stats.replaceChildren();
 for(const [label,value]of [['Nuestra planta',`${g.percent.toFixed(1)}% · ${g.label}`],['Hidratación',`${s.hydration}%`],['Último riego',s.lastWater??'Aún por llegar'],['Cuidados recibidos',`${s.waterDays} riegos · ${s.pets} mimos · ${s.bugs} bichitos`]]){const n=el('div');n.append(el('small',{},label),el('strong',{},value));stats.append(n);}
 $('#return-messages').replaceChildren();
 for(const m of state.messages.filter(m=>m.user_id!==state.profile.id).slice().reverse()){const n=el('article',{class:'return-item'}),name={heart:'Un corazón para ti',hug:'Un abrazo de Chancho',reply:'Una respuesta a tu carta',message:'Unas palabras para ti',butterfly:'Una mariposa de regreso'}[m.type];n.append(el('h3',{},name),el('p',{},m.body),el('small',{},dateLabel(m.at)));if(m.event_id){const e=state.events.find(e=>e.id===m.event_id);if(e)n.append(el('p',{},`En respuesta a «${e.title}»`));}$('#return-messages').append(n);}
 if(!$('#return-messages').children.length)$('#return-messages').append(el('p',{class:'empty-note'},'Cuando Chancho quiera enviarte algo, lo encontrarás aquí. Sin prisas.'));
 $('#sent-events').replaceChildren();
 for(const e of state.events.slice().reverse()){
  const r=state.receipts[e.id],n=el('article',{class:'sent-item'});n.append(el('span',{class:'status-label'},r?.opened_at?'Abierta con cariño':r?'Esperando que la abra':e.status==='draft'?'Borrador guardado':e.delivery==='scheduled'?'Programada · '+dateLabel(e.due_at):'En camino'),el('h3',{},e.title),el('small',{},`${EVENT_TYPES[e.type]} · ${dateLabel(e.created_at)}`));
  if(r?.opened_at)n.append(el('p',{},`Primera apertura: ${new Intl.DateTimeFormat('es-MX',{dateStyle:'medium',timeStyle:'short',timeZone:'America/New_York'}).format(new Date(r.opened_at))} · Virginia`));
  const actions=el('div',{class:'form-actions'});actions.append(button('Ver sorpresa',()=>showEvent(e,{adapter,preview:true}),'text-button'));
  if(!r&&!e.system_key&&e.id!=='final-bloom'){actions.append(button('Editar',()=>edit(e),'text-button'),button('Eliminar',async()=>{await adapter.deleteEvent(e.id);await refresh();toast('Sorpresa eliminada.');},'text-button'));}
  n.append(actions);$('#sent-events').append(n);
 }
 if(!state.events.length)$('#sent-events').append(el('p',{class:'empty-note'},'La primera sorpresa empieza con unas palabras tuyas.'));
 $('#phrase-count').textContent=`300 frases iniciales + ${state.phrases.length} frases tuyas. Se eligen sin repetir hasta recorrer cada categoría.`;
 $('#special-dates').replaceChildren(...state.dates.map(d=>el('div',{class:'date-entry'},`${String(d.day).padStart(2,'0')}/${String(d.month).padStart(2,'0')} · ${d.title}`)));
 if(!$('#settings-form').dataset.initialized){$('#settings-form').elements.letter.value=state.settings.finalLetter;$('#settings-form').elements.probability.value=state.settings.insectProbability;$('#settings-form').dataset.initialized='true';}
}
function fields(){const type=form.elements.type.value;$('#butterfly-fields').hidden=type!=='butterfly';$('#weather-label').hidden=type!=='weather';$('#decoration-label').hidden=type!=='decoration';$('#reward-label').hidden=type!=='butterfly';$('#schedule-label').hidden=form.elements.delivery.value!=='scheduled';form.elements.scheduled.required=form.elements.delivery.value==='scheduled';form.elements.image.required=type==='photo'&&!editingImage;}
function readForm(status='sent'){
 const data=new FormData(form),type=data.get('type'),delivery=data.get('delivery');
 const payload={envelope:data.get('envelope'),duration:Number(data.get('duration'))};
 if(type==='butterfly')Object.assign(payload,{color:data.get('color'),wings:data.get('wings'),butterfly_name:data.get('butterfly_name'),reward:data.get('reward')||null});
 if(type==='weather')payload.weather=data.get('weather');if(type==='decoration')payload.item=data.get('item');if(editingImage)payload.image_path=editingImage;
 const event={type,title:data.get('title').trim(),body:data.get('body').trim(),delivery,status,due_at:delivery==='scheduled'?virginiaToISO(data.get('scheduled')):adapter.now().toISOString(),payload};
 if(data.get('id'))event.id=data.get('id');return validateEvent(event);
}
function edit(e){form.reset();editingImage=e.payload?.image_path??null;for(const k of ['id','type','title','body','delivery'])form.elements.namedItem(k).value=e[k]??'';for(const k of ['envelope','duration','color','wings','butterfly_name','weather','item','reward'])if(e.payload?.[k]!=null)form.elements.namedItem(k).value=e.payload[k];if(e.delivery==='scheduled'){const p=partsAt(e.due_at);form.elements.scheduled.value=`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;}$('#editor-heading').textContent='Un poquito más de cariño';$('#clear-editor').hidden=false;fields();form.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});}
function clear(){form.reset();form.elements.id.value='';editingImage=null;$('#editor-heading').textContent='Prepara una sorpresa';$('#clear-editor').hidden=true;fields();}
function wireForm(id,action){const target=$(id);target.addEventListener('submit',async e=>{e.preventDefault();const b=e.submitter;b.disabled=true;try{await action(new FormData(target));await refresh();toast('Guardado con cariño.');if(id!=='#settings-form')target.reset();}catch(err){toast(err.message);}finally{b.disabled=false;}});}
async function main(){
 adapter=await connect();if(adapter.demo)await adapter.login('','','admin');const user=await requireSession(adapter,true);authorizedId=user.id;
 if(!adapter.demo)unwatch=adapter.watchIdentity(current=>{if(current?.id!==authorizedId)loseAccess();});
 service=new GardenService(adapter,status);
 preview=bootstrapVisuals({canvas:$('#admin-garden-preview'),onError:console.error});
 for(const [id,hour]of [['preview-day','12:00'],['preview-night','23:00']])$('#'+id).addEventListener('click',()=>{const date=virginiaToISO(dayKey(adapter.now())+'T'+hour);preview.setState(state??preview.state,()=>new Date(date));});
 $('#mode-label').textContent=adapter.demo?'REFUGIO DEMO · NO ENVÍA REGALOS REALES':'EL ESCRITORIO PRIVADO DE RACK';$('#garden-link').href=modeLink('index.html',adapter.demo);
 for(const [value,label]of Object.entries(EVENT_TYPES))$('#event-type').append(el('option',{value},label));for(const [value,label]of Object.entries(CATEGORIES))$('#phrase-category').append(el('option',{value},label));
 const catalog=await(await fetch('data/decorations.json')).json();for(const d of catalog){$('#gift-item').append(el('option',{value:d.id},d.name));$('#gift-reward').append(el('option',{value:d.id},d.name));}
 await refresh();if(accessLost)return;fields();$('#admin-decorate').addEventListener('click',()=>openInventory(state,adapter,refresh).catch(fail));$('#event-type').addEventListener('change',fields);$('#delivery').addEventListener('change',fields);$('#clear-editor').addEventListener('click',clear);
 form.addEventListener('submit',async e=>{e.preventDefault();const b=e.submitter;form.querySelectorAll('button').forEach(n=>n.disabled=true);try{
  const event=readForm(b.value);event.id??=crypto.randomUUID();const file=form.elements.image.files[0];if(file){event.payload.image_path=await adapter.upload(file);editingImage=event.payload.image_path;}
  if(event.type==='photo'&&!event.payload.image_path)throw new Error('Añade la fotografía que quieres compartir.');
  await adapter.saveEvent(event);clear();await refresh();toast(event.status==='draft'?'Tu borrador está guardado.':adapter.demo?'Sorpresa de prueba preparada en esta demo.':'La sorpresa quedó preparada para su entrega. ♡');
 }catch(err){toast(err.message);}finally{form.querySelectorAll('button').forEach(n=>n.disabled=false);}});
 $('#preview').addEventListener('click',async()=>{try{const event=readForm('draft'),file=form.elements.image.files[0];if(file){const url=URL.createObjectURL(file);event.payload.image_path=url;setTimeout(()=>URL.revokeObjectURL(url),180000);}await showEvent(event,{adapter,preview:true});}catch(err){toast(err.message);}});
 wireForm('#phrase-form',d=>adapter.addPhrase(d.get('category'),d.get('text').trim()));wireForm('#date-form',d=>adapter.addDate(+d.get('month'),+d.get('day'),d.get('title'),d.get('message')));wireForm('#settings-form',d=>adapter.settings(d.get('letter'),+d.get('probability')));
 $('#send-hug').addEventListener('click',async()=>{try{await service.message('hug','Te dejo un abrazo en nuestro frasco, mi Chancho.');await refresh();toast(adapter.demo?'Abrazo de prueba guardado en esta demo.':'Un abrazo más en el frasco compartido.');}catch(e){toast(e.message);}});
 $('#logout').addEventListener('click',async()=>{await adapter.logout();location.href=modeLink('login.html',adapter.demo);});
 initialized=true;$('#admin-access').hidden=true;$('#admin-shell').inert=false;$('#admin-shell').hidden=false;
 let timer;adapter.subscribe(()=>{clearTimeout(timer);timer=setTimeout(()=>refresh().catch(fail),250);},status);setInterval(()=>refresh().catch(fail),30000);window.addEventListener('online',()=>refresh().catch(fail));document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh().catch(fail);});window.addEventListener('pagehide',()=>{unwatch();adapter.close();preview?.close();},{once:true});
}
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
main().catch(error=>{hideRefuge(error.message);preview?.close();if(!error.redirected)fail(error);});
