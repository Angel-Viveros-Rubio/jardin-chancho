import {$,el,button,modal,toast,particles,icon} from './ui.js';
import {EVENT_TYPES} from './config.js';
import {dateLabel} from './time.js';
import {letterTokens} from './story.js';
export async function showEvent(event,{adapter,service,refresh,scene,audio,preview=false}={}) {
 const {dialog,content}=modal(event.title);
 dialog.classList.add('letter-modal',`envelope-${event.payload?.envelope??'rose'}`);
 content.append(el('p',{class:'eyebrow'},`${EVENT_TYPES[event.type]??'Un recuerdo'}${event.created_at?' · '+dateLabel(event.created_at):''}`));
 if(event.payload?.butterfly_name)content.append(el('p',{},`Te lo trajo ${event.payload.butterfly_name}.`));
 const body=el('div',{class:'letter-body'});
 if(event.payload?.presentation==='chapter'){
  dialog.classList.add('chapter-letter');
  for(const token of letterTokens(event.body))body.append(token.tag?el(token.tag,{},token.text):document.createTextNode(token.text));
 }else body.textContent=event.body;
 content.append(body);
 if(event.payload?.image_path){const img=el('img',{class:'letter-image',alt:event.type==='photo'?event.title:'Una fotografía que Rack adjuntó a esta carta'});content.append(img);try{img.src=preview&&event.payload.image_path.startsWith('blob:')?event.payload.image_path:await adapter.imageURL(event.payload.image_path);}catch(e){img.replaceWith(el('p',{class:'form-note'},e.message));}}
 if(preview){content.append(el('p',{class:'form-note'},'Vista previa · Chancho no ha recibido ni abierto esta sorpresa.'));return;}
 // A visible presentation is NOT an acknowledgement. Persist it before clearing the visitor.
 try{await adapter.openEvent(event.id);}catch(e){toast('No se pudo confirmar la apertura. La sorpresa seguirá esperándote.');return;}
 audio?.effect('gift');animateGift(event,scene);
 const actions=el('div',{class:'form-actions'});
 let favorite=event.favorite;
 const fav=button(favorite?'♥ Guardada en favoritas':'♡ Guardar como favorita',async()=>{await adapter.favorite(event.id,!favorite);favorite=!favorite;fav.textContent=favorite?'♥ Guardada en favoritas':'♡ Guardar como favorita';await refresh();},'button secondary');actions.append(fav);content.append(actions);
 const form=el('form',{class:'reply-form'}),label=el('label',{},'Unas palabras para Rack, si te nace');const textarea=el('textarea',{rows:'3',maxlength:'2000',required:'',placeholder:'Tu respuesta se enviará a su refugio.'});label.append(textarea);const submit=el('button',{type:'submit',class:'button secondary'},'Enviar respuesta ♡');form.append(label,submit);form.addEventListener('submit',async e=>{e.preventDefault();submit.disabled=true;try{await service.message('reply',textarea.value,event.id);textarea.value='';toast(adapter.demo?'Respuesta de prueba guardada en esta demo.':'Tu respuesta llegó al refugio de Rack.');}catch(err){toast(err.message);}finally{submit.disabled=false;}});content.append(el('hr'),form);
 await refresh();
}
export function animateGift(e,scene){
 const dur=Number(e.payload?.duration)||8;
 if(e.type==='weather')scene?.setWeather(e.payload?.weather||'rainbow',dur);
 else if(e.type==='petals')scene?.setWeather('petals',dur);
 else if(e.type==='shooting_star')particles('shooting_star',5);
 else if(e.type==='hug')particles('hug',18);
 else if(e.type==='heart')particles('heart',24);
 else if(e.type==='mystery')particles('spray',24);
 else if(e.type==='decoration')particles('petals',12);
 else if(e.type==='poem')particles('shooting_star',9);
 else if(e.type==='photo')particles('spray',8);
 else if(e.type==='butterfly'){const visitor=$(`[data-event-id="${CSS.escape(e.id)}"]`);if(visitor){visitor.style.animationDuration='1.5s';visitor.classList.add('leaving');setTimeout(()=>visitor.remove(),1600);}particles('heart',5);}
 else particles('heart',8);
}
