import {pixelIcon} from './pixel-icons.js';
import {CONFIG} from './config.js';
export const $=(s,root=document)=>root.querySelector(s);
export function el(tag,attrs={},text){const n=document.createElement(tag);for(const [k,v] of Object.entries(attrs)){if(k==='class')n.className=v;else if(k.startsWith('on'))n.addEventListener(k.slice(2),v);else if(v!==null&&v!==undefined)n.setAttribute(k,v);}if(text!==undefined)n.textContent=text;return n;}
export function toast(text){let box=$('#toast');if(!box){box=el('div',{id:'toast',role:'status','aria-live':'polite'});document.body.append(box);}box.textContent=text;box.classList.add('show');clearTimeout(box.timer);box.timer=setTimeout(()=>box.classList.remove('show'),6000);}
export function modeLink(path,demo){return path+(demo?'?demo=1':'');}
const shapes={
 flower:'M7 1h2v3h3v2h3v3h-3v3H9v3H7v-3H4V9H1V6h3V4h3z M6 6v4h4V6z',
 water:'M6 1h2v2h2v3h2v5h-2v2H4v-2H2V7h2V4h2z M3 14h10v1H3z',
 heart:'M2 3h4v2h3V3h4v2h2v5h-2v2h-2v2H5v-2H3v-2H1V5h1z',
 spray:'M5 1h6v2H8v2h3v9H3V5h3V3H5z M12 3h3v1h-3z M13 6h2v1h-2z',
 mail:'M1 3h14v10H1z M2 4l6 5 6-5 M2 12l4-4 M14 12l-4-4',
 star:'M7 1h2v4h5v3h-3v6H8l-1-3-3 3H2V8H0V5h5z',
 book:'M1 2h5l2 2 2-2h5v12h-5l-2 1-2-1H1z M8 4v11',
 sun:'M6 4h4v2h2v4h-2v2H6v-2H4V6h2z M7 0h2v2H7z M7 14h2v2H7z M0 7h2v2H0z M14 7h2v2h-2z',
 moon:'M5 1h6v2H7v3H5v5h3v2h6v2H6v-2H3v-3H1V5h2V2h2z',
 leaf:'M3 1h12v5h-2v4H9v3H5v2H1v-4h2V7h2V5H3z',
 music:'M5 2h8v9h-2v3H7v-3h4V5H7v8H5v2H1v-4h4z',
 gear:'M5 1h6v3h3v3h2v3h-3v3h-3v3H6v-3H3v-3H0V6h3V3h2z M6 6v4h4V6z',
 butterfly:'M1 1h4v2h2v3h2V3h2V1h4v6h-3v2h2v5h-4v-3H9v4H7v-4H6v3H2V9h2V7H1z',
 arrow:'M1 7h10V3h2v2h2v6h-2v2h-2V9H1z',
 jar:'M4 1h8v3h2v11H2V4h2z M5 7h2v2h2V7h2v4H9v2H7v-2H5z',
 close:'M2 1l6 6 6-6 1 1-6 6 6 6-1 1-6-6-6 6-1-1 6-6-6-6z'
};
export function icon(name){const custom=CONFIG.sprites['icon-'+name];if(custom?.src)return el('img',{src:custom.src,alt:'',class:'icon','aria-hidden':'true'});const pixel=pixelIcon(name);if(pixel)return pixel;const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 16 16');s.setAttribute('aria-hidden','true');s.classList.add('icon');const p=document.createElementNS(s.namespaceURI,'path');p.setAttribute('d',shapes[name]??shapes.flower);p.setAttribute('fill','currentColor');if(['mail','book'].includes(name)){p.setAttribute('fill','none');p.setAttribute('stroke','currentColor');p.setAttribute('stroke-width','1.2');}s.append(p);return s;}
export function hydrateIcons(root=document){root.querySelectorAll('[data-icon]').forEach(n=>{n.prepend(icon(n.dataset.icon));n.removeAttribute('data-icon');});}
export function modal(title,{wide=false}={}){const d=el('dialog',{class:wide?'modal wide':'modal'});const head=el('div',{class:'modal-head'});head.append(el('span',{class:'eyebrow'},'UN PEDACITO DE NOSOTROS'));const close=el('button',{class:'icon-button','aria-label':'Cerrar',onclick:()=>d.close()});close.append(icon('close'));head.append(close);const h=el('h2',{},title),content=el('div',{class:'modal-content'});d.append(head,h,content);d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();}});d.addEventListener('close',()=>d.remove());document.body.append(d);d.showModal();return {dialog:d,content};}
export function button(text,action,className='button'){return el('button',{type:'button',class:className,onclick:async e=>{const b=e.currentTarget;b.disabled=true;try{await action(e);}catch(err){toast(err.message);}finally{b.disabled=false;}}},text);}
export function particles(kind='heart',count=12){if(matchMedia('(prefers-reduced-motion: reduce)').matches)count=3;for(let i=0;i<count;i++){const n=el('span',{class:`particle ${kind}`},kind==='water'?'•':kind==='spray'?'✧':kind==='petals'?'❀':'♥');n.style.setProperty('--x',`${35+Math.random()*30}%`);n.style.setProperty('--dx',`${(Math.random()-.5)*220}px`);n.style.setProperty('--delay',`${i*.045}s`);if(!['water','spray'].includes(kind)){n.textContent='';n.append(icon(kind==='shooting_star'?'star':kind==='petals'?'flower':'heart'));}$('#scene-effects')?.append(n);setTimeout(()=>n.remove(),3500);}}
export function fail(error){console.error(error);toast(error.message||'Algo no pudo completarse. Inténtalo de nuevo.');const status=$('#connection');if(status)status.textContent='No se pudo conectar';}
