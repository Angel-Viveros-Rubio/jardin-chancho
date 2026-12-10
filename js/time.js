import { CONFIG } from './config.js';
export function partsAt(date = new Date(), zone = CONFIG.careZone) {
  return Object.fromEntries(new Intl.DateTimeFormat('en-CA', {timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(date)).filter(p=>p.type!=='literal').map(p=>[p.type,p.value]));
}
export function dayKey(date = new Date(), zone = CONFIG.careZone) { const p=partsAt(date,zone); return `${p.year}-${p.month}-${p.day}`; }
export function dayNumber(key) { if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) throw new Error('Fecha inválida'); return Math.floor(Date.parse(key+'T00:00:00Z')/86400000); }
export function daysBetween(a,b) { return dayNumber(b)-dayNumber(a); }
export function phaseAt(date) { const h=+partsAt(date).hour; return h<5?'madrugada':h<7?'amanecer':h<12?'mañana':h<17?'tarde':h<20?'atardecer':'noche'; }
export function dateLabel(value) { return new Intl.DateTimeFormat('es-MX',{dateStyle:'medium',timeZone:CONFIG.careZone}).format(new Date(value)); }
// Interpret datetime-local explicitly in Virginia, even on a device in Mexico.
// Nonexistent spring-forward times are rejected; a repeated fall hour uses its first occurrence.
export function virginiaToISO(local) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local)) throw new Error('Elige una fecha y hora de Virginia.');
  const base=Date.parse(local+'Z');
  for(let offset=4;offset<=5;offset++) {const d=new Date(base+offset*3600000);const p=partsAt(d);if(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`===local)return d.toISOString();}
  throw new Error('Esa hora no existe por el cambio de horario. Elige otra.');
}
