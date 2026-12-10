import {CONFIG,FINAL_LETTER} from './config.js';
import {dayKey,daysBetween} from './time.js';
import {growthAt,weeklyRecords} from './growth.js';
export function hash(text) {let n=2166136261;for(const c of text)n=Math.imul(n^c.charCodeAt(0),16777619);return n>>>0;}
export function dailyInsects(day, probability=CONFIG.insectProbability) {return hash(day+':bugs')/4294967296<probability?1+hash(day)%3:0;}
export function initialState(now=new Date(),demo=true) {
  return {version:1,profile:{id:'demo-player',role:'player',name:'Chancho'},settings:{startDate:CONFIG.startDate,bloomDate:CONFIG.bloomDate,stageThresholds:CONFIG.stageThresholds,insectProbability:CONFIG.insectProbability,finalLetter:FINAL_LETTER},care:[],daily:{},events:demo?[{id:'welcome',type:'letter',title:'Un lugar para esperarnos',body:'Mi Chancho:\n\nAquí podemos encontrarnos un ratito, aunque nuestras ventanas miren a cielos diferentes. Esta semillita crecerá a su ritmo, igual que las ganas de abrazarte.\n\nNo tienes que cuidar nada perfectamente. Con que llegues, este lugar ya es más bonito.\n\nCon todo mi amor,\nÁngel',delivery:'immediate',status:'sent',created_at:new Date(now).toISOString(),due_at:new Date(now).toISOString(),payload:{envelope:'rose'}}]:[],receipts:{},messages:[],phrases:[],dates:[{id:'christmas',month:12,day:25,title:'Una Navidad juntitos',message:'Mi regalo favorito sigue siendo escucharte sonreír.'},{id:'newyear',month:1,day:1,title:'Otro cielo contigo',message:'Un año que nos acerca al primer abrazo.'},{id:'valentine',month:2,day:14,title:'Mi lugar favorito eres tú',message:'Gracias por hacerme sentir acompañado desde tan lejos.'},{id:'angel-birthday',month:9,day:19,title:'Cumpleaños de Ángel',message:'Mi deseo de cumpleaños tiene tu nombre, Chancho.'}],inventory:['terracotta','pebbles'],equipped:{pot:'terracotta',ornament:'pebbles'},memories:[],requests:{},server_now:new Date(now).toISOString()};
}
export function tick(state,now,{visit=false,action=null}={}) {
  const key=dayKey(now),iso=new Date(now).toISOString();
  state.server_now=iso;
  state.daily[key]??={day:key,watered:false,pets:0,bugs:dailyInsects(key,state.settings.insectProbability),cleared:0};
  for(const special of state.dates) {
    if(key.slice(5)===`${String(special.month).padStart(2,'0')}-${String(special.day).padStart(2,'0')}`) {
      const id=`date-${special.id}-${key}`;
      if(!state.events.some(e=>e.id===id))state.events.push({id,type:'poem',title:special.title,body:special.message,status:'sent',delivery:'immediate',created_at:iso,due_at:iso,payload:{}});
    }
  }
  if(growthAt(now,state.settings).complete&&!state.events.some(e=>e.id==='final-bloom'))state.events.push({id:'final-bloom',type:'letter',title:'Hoy florecemos juntos',body:state.settings.finalLetter,status:'sent',delivery:'immediate',created_at:iso,due_at:iso,payload:{final:true}});
  for(const e of state.events) {
    if(e.status!=='sent'||state.receipts[e.id]||new Date(e.due_at)>new Date(now))continue;
    const eligible=e.delivery==='immediate'||e.delivery==='scheduled'||(e.delivery==='next_visit'&&visit)||(e.delivery==='after_water'&&action==='water'&&new Date(e.created_at)<=new Date(now));
    if(eligible)state.receipts[e.id]={event_id:e.id,delivered_at:iso,opened_at:null,favorite:false};
  }
  const g=growthAt(now,state.settings);
  for(let i=0;i<=g.stage;i++)if(!state.memories.some(m=>m.key===`stage-${i}`))state.memories.push({key:`stage-${i}`,kind:'stage',stage:i,at:iso});
  for(const w of weeklyRecords(now,state.settings))if(!state.memories.some(m=>m.key===w.key))state.memories.push({...w,kind:'week'});
  if(g.elapsed>=7||state.care.filter(c=>c.kind==='water').length>=3)unlock(state,'moon-pot');
  if(state.care.filter(c=>c.kind==='pet'&&c.reward).length>=10)unlock(state,'fairy-lights');
  if(g.elapsed>=30)unlock(state,'craft-block');
  if(g.elapsed>=60)unlock(state,'terraria-star');
  if(g.elapsed>=90)unlock(state,'clover');
  if(g.elapsed>=120)unlock(state,'rack-chancho');
  return state;
}
function unlock(s,id){if(!s.inventory.includes(id))s.inventory.push(id);}
export function applyCare(s,kind,requestId,now) {
  if(!['water','pet','spray'].includes(kind))throw new Error('Acción inválida');
  if(s.requests[requestId])return s.requests[requestId];
  tick(s,now);const d=s.daily[dayKey(now)];let reward=false,amount=0;
  if(kind==='water'&&!d.watered){d.watered=true;reward=true;amount=1;}
  if(kind==='pet'&&d.pets<CONFIG.maxPetRewards){d.pets++;reward=true;amount=1;}
  if(kind==='spray'&&d.cleared<d.bugs){amount=d.bugs-d.cleared;d.cleared=d.bugs;reward=true;}
  if(reward)s.care.push({id:requestId,kind,reward,amount,day:d.day,at:new Date(now).toISOString()});
  const result={reward,amount,kind,day:d.day};s.requests[requestId]=result;
  tick(s,now,{action:kind==='water'&&reward?'water':null});return result;
}
export function summary(s,now=new Date(s.server_now)) {
  const today=s.daily[dayKey(now)]??{watered:false,pets:0,bugs:0,cleared:0};
  const last=s.care.filter(c=>c.kind==='water').at(-1);
  return {today,lastWater:last?.day??null,waterDays:s.care.filter(c=>c.kind==='water').length,pets:s.care.filter(c=>c.kind==='pet').length,bugs:s.care.filter(c=>c.kind==='spray').reduce((a,c)=>a+c.amount,0),hugs:s.messages.filter(m=>m.type==='hug').length+s.events.filter(e=>e.type==='hug'&&s.receipts[e.id]).length,hydration:today.watered?100:last?Math.max(15,70-daysBetween(last.day,dayKey(now))*18):45};
}
export function visibleEvents(s){return s.events.filter(e=>s.receipts[e.id]).map(e=>({...e,...s.receipts[e.id]}));}
export function validateEvent(e) {
  if(!['letter','butterfly','shooting_star','hug','heart','photo','poem','decoration','mystery','petals','weather'].includes(e.type))throw new Error('Tipo de regalo inválido');
  if(!e.title?.trim()||e.title.length>120||!e.body?.trim()||e.body.length>12000)throw new Error('Escribe título (hasta 120) y mensaje (hasta 12000 caracteres).');
  if(!['immediate','next_visit','scheduled','after_water'].includes(e.delivery))throw new Error('Entrega inválida');
  if(!Number.isFinite(Date.parse(e.due_at)))throw new Error('Fecha inválida');
  return e;
}
