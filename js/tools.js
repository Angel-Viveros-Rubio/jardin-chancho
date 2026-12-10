export function wireTools({document:doc=document,care,onSelect=()=>{}}){
 let selected='pet';const byKind={water:doc.querySelector('#water'),pet:doc.querySelector('#pet'),spray:doc.querySelector('#spray')};
 const hints={water:'Toca la tierra para darle una gotita de amor.',pet:'Toca o acaricia suavemente sus hojitas.',spray:'Toca la planta para apartar los bichitos oscuros.'};
 function choose(kind){if(!byKind[kind])return;selected=kind;for(const [key,b] of Object.entries(byKind)){b.classList.toggle('selected',key===kind);b.setAttribute('aria-pressed',String(key===kind));}doc.querySelector('#scene').dataset.tool=kind;doc.querySelector('#tool-instruction').textContent=hints[kind];doc.querySelector('#plant-hint').textContent=kind==='water'?'Regar con cariño':kind==='spray'?'Cuidar sus hojas':'Una caricia para ti';onSelect(kind);}
 for(const [kind,b] of Object.entries(byKind)){b.addEventListener('click',()=>choose(kind));b.addEventListener('dragstart',e=>{choose(kind);e.dataTransfer.setData('text/bloom-tool',kind);e.dataTransfer.effectAllowed='copy';});}
 const plant=doc.querySelector('#pet-plant');plant.addEventListener('click',()=>care(selected));plant.addEventListener('dragover',e=>{e.preventDefault();});plant.addEventListener('drop',e=>{e.preventDefault();const kind=e.dataTransfer.getData('text/bloom-tool');if(byKind[kind]){choose(kind);care(kind);}});
 let pointer=null;plant.addEventListener('pointerdown',e=>{pointer={x:e.clientX,y:e.clientY};});plant.addEventListener('pointerup',e=>{if(selected==='pet'&&pointer&&Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)>15)care('pet');pointer=null;});
 for(const id of ['water-now','table-water'])doc.querySelector('#'+id).addEventListener('click',()=>care('water'));
 doc.querySelector('#table-spray').addEventListener('click',()=>care('spray'));
 doc.addEventListener('keydown',e=>{if(e.target.closest?.('input,textarea,select,dialog'))return;const kind={1:'water',2:'pet',3:'spray'}[e.key];if(kind){e.preventDefault();choose(kind);}});
 choose('pet');return {choose,get selected(){return selected;}};
}
