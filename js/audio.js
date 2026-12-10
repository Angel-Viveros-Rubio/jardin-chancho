import {storage} from './storage.js';
export class AudioGarden {
 constructor(){this.prefs=storage.get('bloom:preferences',{effects:false,music:false});this.ctx=null;this.timer=null;this.note=0;}
 async unlock(){if(!this.ctx)this.ctx=new (window.AudioContext||window.webkitAudioContext)();if(this.ctx.state==='suspended')await this.ctx.resume();}
 tone(hz,seconds=.2,type='sine',volume=.035){if(!this.ctx||this.ctx.state!=='running')return;const o=this.ctx.createOscillator(),g=this.ctx.createGain();o.type=type;o.frequency.value=hz;g.gain.setValueAtTime(0,this.ctx.currentTime);g.gain.linearRampToValueAtTime(volume,this.ctx.currentTime+.03);g.gain.exponentialRampToValueAtTime(.0001,this.ctx.currentTime+seconds);o.connect(g);g.connect(this.ctx.destination);o.start();o.stop(this.ctx.currentTime+seconds);}
 effect(kind){if(!this.prefs.effects)return;const frequencies=kind==='water'?[880,740,660,540]:kind==='spray'?[1200,1050,1400]:[523,659,784];frequencies.forEach((f,i)=>setTimeout(()=>this.tone(f,.3,'sine',.025),i*90));}
 async set(key,value){this.prefs[key]=value;try{storage.set('bloom:preferences',this.prefs);}catch{}if(value)await this.unlock();clearInterval(this.timer);if(this.prefs.music){const melody=[261.63,329.63,392,329.63,293.66,349.23,440,392,329.63,293.66,261.63,196];this.timer=setInterval(()=>{if(!document.hidden)this.tone(melody[this.note++%melody.length],1.8,'sine',.018);},950);}}
}
