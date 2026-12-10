import {CONFIG} from './config.js';
import {partsAt} from './time.js';
import {$,el,icon} from './ui.js';
export function renderClocks(now){for(const [id,zone] of [['angel',CONFIG.angelZone],['chancho',CONFIG.careZone]]){const p=partsAt(now,zone),root=$(`#clock-${id}`);if(!root)continue;const day=+p.hour>=7&&+p.hour<20;const symbol=root.querySelector('.clock-symbol');symbol.replaceChildren(icon(day?'sun':'moon'));root.querySelector('time').dateTime=new Date(now).toISOString();root.querySelector('time').textContent=`${p.hour}:${p.minute}`;root.querySelector('.clock-date').textContent=new Intl.DateTimeFormat('es-MX',{timeZone:zone,day:'numeric',month:'short'}).format(now);}}
