import {el,modal,icon} from './ui.js';
import {introLines,TypewriterSequence} from './story.js';
export function showPlantSurprise(event,{receive,reduced=()=>false}={}){
 const {dialog,content}=modal('Tu plantita tiene algo que decirte');
 dialog.classList.add('plant-dialog');
 const heading=dialog.querySelector('h2');heading.classList.add('sr-only');
 dialog.querySelector('.eyebrow').textContent='TU PLANTITA';
 const portrait=el('div',{class:'plant-portrait','aria-hidden':'true'});portrait.append(icon('flower'));
 const words=el('div',{class:'plant-words'}),text=el('p',{class:'plant-line','aria-hidden':'true'}),accessible=el('p',{class:'sr-only','aria-live':'polite','aria-atomic':'true'}),hint=el('p',{class:'plant-hint'}),next=el('button',{type:'button',class:'button plant-next'},'Continuar');
 words.append(text,accessible,hint,next);content.append(portrait,words);
 let previous=-1;
 const sequence=new TypewriterSequence(introLines(event),{reduced,render(frame){
  text.textContent='* '+frame.text;
  if(previous!==frame.index){accessible.textContent=frame.full;previous=frame.index;}
  next.textContent=frame.typing?'Mostrar frase completa':frame.last?'Recibir mi carta ♡':'Continuar ▸';
  hint.textContent=`${frame.index+1} / ${frame.total} · Enter, espacio o Z para continuar`;
 },finish(){dialog.close();Promise.resolve(receive(event)).catch(error=>console.error('Carta:',error));}});
 dialog.addEventListener('keydown',event=>{if(['Enter',' ','z','Z'].includes(event.key)&&event.target===next){event.preventDefault();if(!event.repeat)sequence.advance();}});
 next.addEventListener('click',()=>sequence.advance());
 dialog.addEventListener('close',()=>sequence.close(),{once:true});
 sequence.start();next.focus();
 return dialog;
}
