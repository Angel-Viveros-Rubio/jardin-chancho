import {el,icon,toast} from './ui.js';
const glyph={butterfly:'butterfly',hug:'heart',heart:'heart',shooting_star:'star',poem:'star',photo:'book',decoration:'flower',mystery:'jar',weather:'sun',petals:'flower'};
export function renderVisitors(root,events,open,{progress=.3}={}){
 const wanted=events.filter(e=>e.type!=='letter'&&!e.opened_at);
 const ids=new Set(wanted.map(e=>e.id));
 for(const node of root.children)if(!ids.has(node.dataset.eventId)&&!node.classList.contains('leaving'))node.remove();
 for(const [i,e] of wanted.entries()){
  if(root.querySelector(`[data-event-id="${CSS.escape(e.id)}"]`))continue;
  const b=el('button',{class:`visitor ${e.type} ${e.payload?.wings??'round'}`,'aria-label':`Abrir sorpresa: ${e.title}`,'data-event-id':e.id});
  // Only a valid hex color reaches style; text never becomes HTML or CSS.
  if(/^#[0-9a-f]{6}$/i.test(e.payload?.color??''))b.style.color=e.payload.color;
  b.style.left=`${56+i%3*6}%`;b.style.top=`${64-progress*35+Math.floor(i/3)%3*6}%`;
  b.style.animationDuration=`${Math.max(3,Math.min(60,Number(e.payload?.duration)||4))}s`;
  b.append(icon(glyph[e.type]??'butterfly'),el('small',{},e.payload?.butterfly_name||'Para ti'));
  b.addEventListener('click',()=>open(e).catch(err=>toast(err.message)));root.append(b);
 }
}
