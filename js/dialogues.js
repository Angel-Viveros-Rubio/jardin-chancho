import {storage} from './storage.js';
export const CATEGORIES={morning:'Buenos días',night:'Buenas noches',water:'Al regar',pet:'Caricias',spray:'Repelente',return:'Al volver',special:'Días especiales',weather:'Clima',gift:'Regalos',growth:'Crecimiento',idle:'Ratitos tranquilos',sky:'Sol y Luna',missing:'Cuando lo extraña'};
export class Dialogues {
 constructor(bank){this.bank=bank;this.custom=[];this.sessionBags={};}
 static async create(){const r=await fetch('data/dialogues.json');if(!r.ok)throw new Error('No se encontraron las frases del jardín.');return new Dialogues(await r.json());}
 setCustom(phrases){this.custom=phrases;}
 next(category){const list=[...(this.bank[category]??this.bank.idle),...this.custom.filter(p=>p.category===category).map(p=>p.text)];const sensitive=category==='missing';const key=`bloom:dialogues:${category}`;let bag=sensitive?(this.sessionBags[category]??[]):storage.get(key,[]);bag=bag.filter(t=>list.includes(t));if(!bag.length){bag=[...new Set(list)];for(let i=bag.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]];}}const phrase=bag.pop();if(sensitive)this.sessionBags[category]=bag;else try{storage.set(key,bag);}catch{this.sessionBags[category]=bag;}return phrase;}
}
