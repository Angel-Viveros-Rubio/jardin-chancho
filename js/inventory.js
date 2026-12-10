import {el,button,modal,icon} from './ui.js';
export async function openInventory(state,adapter,refresh){
 const {content}=modal('Un jardín muy nuestro',{wide:true});const catalog=await(await fetch('data/decorations.json')).json();const grid=el('div',{class:'decoration-grid'});
 for(const item of catalog){const unlocked=state.inventory.includes(item.id),equipped=state.equipped[item.slot]===item.id;const card=el('article',{class:'decoration-item'});card.append(icon(item.slot==='pot'?'flower':'star'),el('h3',{},item.name),el('p',{},unlocked?'Un pequeño detalle que ya es de ustedes.':item.unlock));const b=button(equipped?'Ya está en tu jardín':unlocked?'Poner en el jardín':'Todavía está creciendo',async()=>{await adapter.equip(item.id);await refresh();b.textContent='Puesto con cariño ♡';},'button secondary');b.disabled=!unlocked||equipped;card.append(b);grid.append(card);}content.append(grid);
}
