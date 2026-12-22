import {CONFIG,FINAL_LETTER} from './config.js';
import {bootstrapVisuals} from './bootstrap.js';
import {DialogueView} from './dialogue-view.js';
import {wireTools} from './tools.js';
import {connect,GardenService} from './service.js';
import {requireSession} from './auth.js';
import {growthAt} from './growth.js';
import {dayKey,partsAt,phaseAt,virginiaToISO} from './time.js';
import {summary,visibleEvents} from './core.js';
import {Dialogues} from './dialogues.js';
import {GardenScene} from './scene.js';
import {AudioGarden} from './audio.js';
import {renderClocks} from './clocks.js';
import {showEvent} from './letters.js';
import {plantSurprise} from './story.js';
import {showPlantSurprise} from './plant-surprise.js';
import {renderVisitors} from './events.js';
import {openAlbum} from './memories.js';
import {openInventory} from './inventory.js';
import {storage} from './storage.js';
import {$,el,button,modal,toast,particles,hydrateIcons,modeLink,fail} from './ui.js';
hydrateIcons();
let adapter,service,dialogues,scene,audio,state,busy=false,refreshing=false,lastDay,known=new Set(),initial=true,visuals,dialogueView,ready=false;
const introduced=new Set();let plantDialog=null;
function offerPlantSurprise(){
 const gift=plantSurprise(state);if(!gift||introduced.has(gift.id)||plantDialog)return;
 queueMicrotask(()=>{if(document.hidden||document.querySelector('dialog[open]')||plantDialog)return;beginPlantSurprise(gift);});
}
function beginPlantSurprise(event){
 if(plantDialog)return;introduced.add(event.id);
 plantDialog=showPlantSurprise(event,{reduced:()=>scene.reduced,receive:gift=>showEvent(gift,{adapter,service,refresh,scene,audio})});
 plantDialog.addEventListener('close',()=>{plantDialog=null;},{once:true});
}
function status(value){$('#connection').textContent={demo:'Demo local · guardada',connected:'Jardín sincronizado',live:'En compañía · tiempo real',polling:'Conectado · comprobando novedades',offline:'Sin conexión · pendientes guardados aquí'}[value]??value;$('#connection').classList.toggle('offline',value==='offline');if(adapter?.demo&&adapter.volatile)$('#connection').textContent='Demo temporal · no se guarda al cerrar';}
function say(category,text){let line=text;try{line??=dialogues?.next(category);}catch{}dialogueView.show(line||'Hola, mi Chancho. Qué bonito que estés aquí.');}
async function refresh(visit=false){if(refreshing)return;refreshing=true;try{state=await service.load(visit);dialogues.setCustom(state.phrases);render();if(!adapter.offline&&await service.flush()){state=await service.load();render();}}finally{refreshing=false;}}
function render(){
 const now=adapter.now(),g=growthAt(now,state.settings),s=summary(state,now);lastDay=dayKey(now);ready=true;visuals.setState(state,()=>adapter.now());
 $('#admin-link').hidden=!adapter.demo&&state.profile.role!=='admin';
 if(!adapter.demo)$('#session-link').textContent=state.profile.name+' · Cambiar de cuenta';
 scene.update(state,now);renderClocks(now);
 $('#days-left').textContent=g.complete?g.since:g.remaining;$('#count-label').textContent=g.complete?'DESDE NUESTRO PRIMER ABRAZO':'NOS ENCONTRAMOS EN';
 $('#encounter-date').textContent=new Intl.DateTimeFormat('es-MX',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(state.settings.bloomDate+'T12:00:00Z'));
 $('#stage-label').textContent=g.label;$('#growth-label').textContent=`${g.percent.toFixed(1)}% de nuestro camino`;$('#growth-progress').value=g.percent;$('#touch-sun').hidden=!g.complete;
 $('#hydration').value=s.hydration;$('#hydration-label').textContent=`${s.hydration}%`;$('#wellbeing-label').textContent=s.today.watered?'Regadita y feliz de verte':'Un poquito de agua, mucho amor';
 $('#water-now').textContent=s.today.watered?'Agua de hoy: lista':'Regar ahora';$('#care-note').textContent=adapter.demo?(adapter.volatile?'Demo temporal · sin guardar':'Cuidados demo · en este navegador'):'Cuidados compartidos confirmados';$('#water').setAttribute('aria-label',s.today.watered?'La planta ya recibió agua hoy':'Regar la planta');
 $('#bugs-label').textContent=s.today.bugs>s.today.cleared?`${s.today.bugs-s.today.cleared} bichitos en las hojas`:'Todo en calma';
 const phase=phaseAt(now);$('#phase-label').textContent=`${phase[0].toUpperCase()+phase.slice(1)} en Virginia`;
 const events=visibleEvents(state),unread=events.filter(e=>!e.opened_at),mail=unread.filter(e=>e.type==='letter');$('#mail-badge').hidden=!mail.length;$('#mail-badge').textContent=mail.length;$('#open-mailbox').setAttribute('aria-label',`Abrir el buzón, ${mail.length} cartas nuevas`);
 $('#gift-status').textContent=unread.length?`${unread.length} sorpresita${unread.length===1?'':'s'} por abrir`:'Tu mesa guarda sus palabras';renderVisitors($('#visitors'),events,open,{progress:g.progress});
 const fresh=unread.filter(e=>!known.has(e.id));if(!initial&&fresh.length){say('gift');audio.effect('gift');}known=new Set(events.map(e=>e.id));
 if(g.complete&&!$('#scene').dataset.bloom){$('#scene').dataset.bloom='true';$('#scene').classList.add('bloom-celebration');if(!storage.get('bloom:finale:'+ (adapter.demo?'demo':state.profile.id))){celebrate();try{storage.set('bloom:finale:'+(adapter.demo?'demo':state.profile.id),true);}catch{}}}
 initial=false;offerPlantSurprise();
}
async function open(event){if(plantSurprise({...state,events:[event]})){beginPlantSurprise(event);return;}await showEvent(event,{adapter,service,refresh,scene,audio});}
async function care(kind){
 if(!ready||!service){toast('Los cuidados todavía no están conectados. Tu planta y sus relojes siguen aquí.');return;}if(busy)return;busy=true;try{await audio.unlock();const res=await service.care(kind);if(res.pending){toast('Guardé tu gesto en este dispositivo. Se confirmará cuando vuelva la conexión.');return;}state=service.state;render();scene?.react(kind);audio.effect(kind);if(kind==='water'){say('water',res.reward?null:'Mis raíces ya tienen agua por hoy. Una caricia siempre es bienvenida.');}else if(kind==='pet'){particles('heart',9);say('pet');}else{particles('spray',15);say('spray',res.reward?null:'Todo está tranquilo. Las mariposas amigas pueden seguir jugando.');}}catch(e){toast(e.message);}finally{busy=false;}
}
function celebrate(){particles('petals',35);scene.setWeather('petals',30);scene.bloomStart=performance.now();if(audio.prefs.effects||audio.prefs.music)[523,659,784,1047].forEach((f,i)=>setTimeout(()=>audio.tone(f,1.8,'sine',.025),i*350));say('special','Hoy, mi amor, por fin puedo florecer a tu lado.');toast('Nuestra flor se abrió. Tu carta del primer abrazo te espera en el buzón.');}
function preferences(){const {content}=modal('Que este rincón se sienta tuyo');for(const [key,title]of [['effects','Sonidos suaves de agua y cariño'],['music','Melodía tranquila del jardín']]){const label=el('label',{class:'checkbox-label'}),input=el('input',{type:'checkbox'});input.checked=audio.prefs[key];input.addEventListener('change',()=>audio.set(key,input.checked).catch(e=>toast(e.message)));label.append(input,el('span',{},title));content.append(label);}const label=el('label',{class:'checkbox-label'}),input=el('input',{type:'checkbox'});input.checked=scene.reduced;input.addEventListener('change',()=>{scene.reduced=input.checked;document.body.dataset.reduced=String(input.checked);storage.set('bloom:reduced',input.checked);});label.append(input,el('span',{},'Reducir el movimiento'));content.append(label,el('p',{class:'form-note'},'La música comienza cuando la activas o tocas el jardín. Puedes cambiar cada sonido por separado.'));if(growthAt(adapter.now(),state.settings).complete)content.append(button('Volver a ver nuestra floración',()=>{celebrate();const e=visibleEvents(state).find(e=>e.payload?.final);if(e)open(e);},'button secondary'));content.append(button('Cerrar mi sesión',async()=>{await adapter.logout();location.href=modeLink('login.html',adapter.demo);},'text-button'));}
function sendLove(){const {dialog,content}=modal('Un cariño de vuelta');content.append(el('p',{},'Algo pequeñito para que Rack también te sienta cerquita. Solo se envía lo que tú elijas.'));const row=el('div',{class:'form-actions'});for(const [type,title]of [['heart','Un corazón ♥'],['hug','Un abrazo'],['butterfly','Una mariposa']])row.append(button(title,async()=>{await service.message(type,{heart:'Te mando un corazón, Rack. ♥',hug:'Un abrazo guardadito para ti.',butterfly:'Mi mariposa también sabe el camino hasta ti.'}[type]);await refresh();toast(adapter.demo?'Cariño de prueba guardado en la demo.':'Tu cariño llegó al refugio de Rack.');particles('heart',14);},'button secondary'));content.append(row);const form=el('form'),label=el('label',{},'O unas palabras tuyas');label.style.marginTop='25px';const text=el('textarea',{rows:'3',maxlength:'2000',required:'',placeholder:'Hoy quería decirte…'});label.append(text);const b=el('button',{class:'button',type:'submit'},'Enviar con amor');form.append(label,b);form.addEventListener('submit',async e=>{e.preventDefault();b.disabled=true;try{await service.message('message',text.value);await refresh();toast(adapter.demo?'Mensaje guardado en esta demo.':'Tus palabras llegaron.');dialog.close();}catch(err){toast(err.message);}finally{b.disabled=false;}});content.append(form);}
function setupLab(){
 if(!adapter.demo)return;$('#lab').hidden=false;
 $('#demo-plant-story').addEventListener('click',async()=>{await adapter.simulatePlantStory();await refresh(true);});
 $('#demo-date').addEventListener('change',async e=>{try{adapter.setTime(virginiaToISO(e.target.value));await refresh(true);say('growth');}catch(err){toast(err.message);}});
 $('#demo-weather').addEventListener('change',e=>{scene.setWeather(e.target.value,120);say('weather');});
 for(const [id,type]of [['demo-letter','letter'],['demo-butterfly','butterfly']])$('#'+id).addEventListener('click',async()=>{try{await adapter.simulateGift(type);await refresh(true);say('gift');}catch(err){toast(err.message);}});
 $('#demo-bugs').addEventListener('click',async()=>{await adapter.simulateBugs();await refresh();toast('Tres insectos demo esperan al repelente.');});
 $('#demo-offline').addEventListener('click',async e=>{adapter.offline=!adapter.offline;e.target.textContent=adapter.offline?'Reconectar demo':'Simular desconexión';status(adapter.offline?'offline':'demo');if(!adapter.offline){await refresh();await service.flush();await refresh();}});
 $('#demo-final').addEventListener('click',async()=>{adapter.setTime('2027-10-01T16:00:00Z');$('#demo-date').value='2027-10-01T12:00';await refresh(true);celebrate();});
 $('#demo-reset').addEventListener('click',async()=>{await adapter.reset();storage.remove('bloom:queue:demo');storage.remove('bloom:finale:demo');location.reload();});
}
async function main(){
 adapter=await connect();if(adapter.demo)await adapter.login('','','player');await requireSession(adapter);
 service=new GardenService(adapter,status);dialogues=await Dialogues.create().catch(()=>({next:()=> 'Qué bonito compartir este ratito contigo.',setCustom(){}}));scene.reduced=storage.get('bloom:reduced',scene.reduced);document.body.dataset.reduced=String(scene.reduced);
 $('#mode-label').textContent=adapter.demo?'DEMO · JARDÍN DE PRUEBA':'UN RINCONCITO PRIVADO PARA LOS DOS';$('#admin-link').href=modeLink('admin.html',adapter.demo);$('#session-link').href=modeLink('login.html',adapter.demo);
 if(adapter.demo)$('#admin-link').textContent='El refugio demo de Rack ↗';
 await refresh(true);if(state.profile.role==='admin'&&!adapter.demo){toast('Estás viendo el jardín como Rack. Sus cuidados están reservados para Chancho.');}
 const previous=storage.get('bloom:last-visit:'+(adapter.demo?'demo':state.profile.id));const now=adapter.now();say(previous&&Date.parse(now)-Date.parse(previous)>3*86400000?'return':+partsAt(now).hour<19?'morning':'night');try{storage.set('bloom:last-visit:'+(adapter.demo?'demo':state.profile.id),now.toISOString());}catch{}
 $('#session-link').addEventListener('click',async e=>{e.preventDefault();await adapter.logout();location.href=modeLink('login.html',adapter.demo);});
 $('#letters').addEventListener('click',()=>openAlbum(state,open,{mailOnly:true}));$('#jar-tool').addEventListener('click',()=>$('#open-jar').click());
 for(const id of ['album'])$('#'+id).addEventListener('click',()=>openAlbum(state,open));
 $('#open-mailbox').addEventListener('click',()=>openAlbum(state,open,{mailOnly:true}));$('#decorate').addEventListener('click',()=>openInventory(state,adapter,refresh).catch(fail));
 $('#preferences').addEventListener('click',preferences);$('#send-love').addEventListener('click',sendLove);
 $('#open-jar').addEventListener('click',()=>{const {content}=modal('Abrazos para cuando nos encontremos');content.append(el('h3',{},`${summary(state,adapter.now()).hugs} abrazos guardaditos`),el('p',{class:'letter-body'},'Todos estos abrazos están guardados para cuando podamos encontrarnos.'),button('Dejarle un abrazo a Rack',async()=>{await service.message('hug','Otro abrazo para guardarnos cerquita.');await refresh();toast(adapter.demo?'Un abrazo demo más en el frasco.':'Un abrazo más en nuestro frasco.');particles('heart',15);}));});
 $('#missing').addEventListener('click',()=>{const {content}=modal('Ven, mi Chancho');content.append(el('p',{class:'letter-body'},dialogues.next('missing')),el('p',{class:'letter-body'},'Si pudiera, ahora mismo estaría abrazándote.\nNo para decir nada perfecto,\nsino para que sintieras, un ratito,\nque no tienes que sostenerlo todo tú.\n\nCon amor, Rack.'),el('p',{class:'form-note'},'Este botón es solo un refugio. No avisa a nadie ni guarda cuántas veces vienes.'));particles('heart',20);});
 $('#touch-sky').addEventListener('click',()=>{const {content}=modal('El Sol y nuestra Luna');content.append(el('p',{class:'letter-body'},dialogues.next('sky')),el('p',{class:'letter-body'},'Aunque tu noche llegue\nantes que mi oscuridad,\nmi voz buscará la tuya\ny nos volveremos a encontrar.'));});
 $('#touch-sun').addEventListener('click',()=>$('#touch-sky').click());
 for(const [id,key,title,body] of [['secret-star-two','calls','Una voz para volver a casa','Espero el momento de escucharte,\nno porque el día necesite ser perfecto,\nsino porque tu voz, mi Chancho,\nle encuentra un rincón tibio al silencio.'],['secret-star-three','worlds','Nuestros otros mundos','Entre bloques levantamos una casa,\nen Terraria inventamos una aventura,\ny entre capítulos y noches de llamada\nfuimos encontrando nuestra propia ternura.']])$('#'+id).addEventListener('click',async()=>{const {content}=modal(title);content.append(el('p',{class:'letter-body'},body));try{await adapter.discover(key,title,body);await refresh();}catch{toast('Volveremos a guardar este poema al reconectar.');}});
 $('#secret-star').addEventListener('click',async()=>{const title='Una constelación para dos',body='No medimos el amor\ncon el tamaño de la distancia.\nLo encontramos en tu risa,\nen una llamada que se alarga,\nen elegirnos otra vez\naunque hoy no podamos tocarnos.';const {content}=modal(title);content.append(el('p',{class:'letter-body'},body));try{await adapter.discover('constellation',title,body);await refresh();}catch(e){toast('El poema sigue aquí; podremos guardarlo al reconectar.');}});
 setupLab();let timer;adapter.subscribe(()=>{clearTimeout(timer);timer=setTimeout(()=>refresh().catch(fail),250);},status);
 setInterval(()=>refresh().catch(fail),CONFIG.pollMilliseconds);setInterval(()=>{const n=adapter.now();if(dayKey(n)!==lastDay)refresh(true).catch(fail);},1000);
 setInterval(()=>{if(!document.hidden&&!document.querySelector('dialog[open]'))say('idle');},48000);
 window.addEventListener('online',()=>refresh(true).catch(fail));window.addEventListener('offline',()=>status('offline'));document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh(true).catch(fail);});
 document.addEventListener('pointerdown',()=>{if(audio.prefs.music||audio.prefs.effects)audio.unlock().then(()=>{if(audio.prefs.music&&!audio.timer)audio.set('music',true);}).catch(()=>{});},{once:true});
 window.addEventListener('pagehide',()=>{adapter.close();visuals.close();dialogueView.close();clearInterval(audio.timer);},{once:true});
}
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
function startVisuals(){
 audio=new AudioGarden();
 dialogueView=new DialogueView($('#dialogue'),{reduced:()=>scene?.reduced??false});
 visuals=bootstrapVisuals({canvas:$('#garden-canvas'),onGrowth(g,now){$('#days-left').textContent=g.complete?g.since:g.remaining;$('#count-label').textContent=g.complete?'DESDE NUESTRO PRIMER ABRAZO':'FALTAN';$('#growth-label').textContent=`${g.percent.toFixed(1)}% de nuestro camino`;$('#growth-progress').value=g.percent;$('#stage-label').textContent=g.label;document.body.dataset.phase=phaseAt(now);},onError:err=>console.error('Visual:',err)});
 scene=visuals.scene;state=visuals.state;$('#hydration-label').textContent='—';$('#care-note').textContent='Esperando datos confirmados';
 wireTools({care});say('morning','Hola, mi Chancho. Este rinconcito siempre tiene un lugar para ti.');
}
startVisuals();
main().catch(error=>{ready=false;status('offline');$('#mode-label').textContent='Vista del jardín · sin datos compartidos';$('#care-note').textContent='Los cuidados necesitan conexión';say('return','El cielo y tu plantita siguen aquí. Estamos esperando la conexión de sus cuidados.');fail(error);});
