import {el,button,modal,icon} from './ui.js';
import {visibleEvents} from './core.js';
import {STAGES,EVENT_TYPES} from './config.js';
import {dateLabel} from './time.js';
export function plantCapture(progress){
 const c=document.createElement('canvas');c.width=96;c.height=96;const x=c.getContext('2d');x.fillStyle='#e9ecdd';x.fillRect(0,0,96,96);x.fillStyle='#adbca0';x.fillRect(0,79,96,17);x.fillStyle='#bd826b';x.fillRect(33,67,31,7);x.fillRect(36,74,25,16);const height=7+progress*48;x.fillStyle='#67875e';x.fillRect(47,67-height,3,height);for(let i=0;i<1+Math.floor(progress*7);i++){x.fillStyle=i%2?'#8ba573':'#6c925d';x.fillRect(i%2?49:35,62-i*height/8,12,5);}if(progress>.65){x.fillStyle='#ce9ba9';x.fillRect(42,61-height,14,13);}if(progress===1){x.fillStyle='#db9eaf';x.fillRect(36,13,25,14);x.fillRect(42,7,14,26);x.fillStyle='#e8d094';x.fillRect(44,15,9,9);}return c.toDataURL('image/png');
}
export function openAlbum(state,openEvent,{mailOnly=false}={}){
 const {content}=modal(mailOnly?'Tu buzón de Ángel':'Las cosas que se quedan',{wide:true});
 const filters=el('div',{class:'collection-filters'}),list=el('div',{class:'collection-list'});
 let filter=mailOnly?'letter':'all';
 function render(){list.replaceChildren();const events=visibleEvents(state).filter(e=>filter==='all'||filter==='favorite'&&e.favorite||filter==='letter'&&e.type==='letter'||filter==='gift'&&e.type!=='letter');
  for(const e of events.slice().reverse()){const row=el('article',{class:'memory-item'});row.append(el('small',{},`${EVENT_TYPES[e.type]} · ${dateLabel(e.delivered_at)}${e.favorite?' · ♥':''}`),el('h3',{},e.title),button(e.opened_at?'Volver a leer':'Abrir con cariño ♡',()=>openEvent(e),'text-button'));list.append(row);}
  if(filter==='all'||filter==='growth')for(const m of state.memories.slice().reverse()){
   const row=el('article',{class:'memory-item'});
   if(m.kind==='week'){row.append(el('img',{src:plantCapture(Number(m.progress)),alt:`Representación de la planta en la semana ${m.week+1}`,class:'week-image'}),el('h3',{},`Nuestra semana ${m.week+1}`),el('p',{},'Un retrato de cómo crecía nuestra espera.'),el('small',{},`${dateLabel(m.at)} · generado al visitar el jardín`));}
   else if(m.kind==='stage'){row.append(el('h3',{},STAGES[m.stage]),el('small',{},`Lo descubrimos el ${dateLabel(m.at)}`));}
   else row.append(el('h3',{},m.title),el('p',{class:'letter-body'},m.body));
   list.append(row);
  }
  if(!list.children.length)list.append(el('p',{class:'empty-note'},'Aquí guardaremos los pequeños momentos que todavía están por llegar.'));
 }
 for(const [id,title] of [['all','Todo'],['letter','Cartas'],['gift','Regalos y mariposas'],['favorite','Favoritas'],['growth','Nuestro camino']])filters.append(button(title,()=>{filter=id;render();},'button secondary'));
 content.append(filters,list);render();return content;
}
