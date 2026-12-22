// A server receipt, rather than the device clock, unlocks a plant's surprise.
export function plantSurprise(state){
 if(state?.profile?.role!=='player')return null;
 return state.events.find(event=>event.type==='letter'&&state.receipts?.[event.id]&&!state.receipts[event.id].opened_at&&introLines(event).length)??null;
}
export function introLines(event){
 const lines=event?.payload?.plant_intro;
 return Array.isArray(lines)&&lines.length>0&&lines.length<=12&&lines.every(line=>typeof line==='string'&&line.trim()&&line.length<=500)?lines:[];
}
export class TypewriterSequence{
 constructor(lines,{render=()=>{},finish=()=>{},reduced=()=>false,schedule=(fn,ms)=>setInterval(fn,ms),cancel=id=>clearInterval(id)}={}){
  this.lines=lines.map(line=>Array.from(line));this.render=render;this.finish=finish;this.reduced=reduced;this.schedule=schedule;this.cancel=cancel;this.index=0;this.count=0;this.done=false;this.timer=null;
 }
 start(){if(!this.lines.length){this.done=true;this.finish();return;}this.show();}
 snapshot(){return {text:this.lines[this.index].slice(0,this.count).join(''),full:this.lines[this.index].join(''),typing:this.count<this.lines[this.index].length,last:this.index===this.lines.length-1,index:this.index,total:this.lines.length};}
 stop(){if(this.timer!==null){this.cancel(this.timer);this.timer=null;}}
 show(){this.stop();this.count=this.reduced()?this.lines[this.index].length:0;this.render(this.snapshot());if(this.count<this.lines[this.index].length)this.timer=this.schedule(()=>{this.count++;this.render(this.snapshot());if(this.count===this.lines[this.index].length)this.stop();},30);}
 advance(){if(this.done)return;const line=this.lines[this.index];if(this.count<line.length){this.stop();this.count=line.length;this.render(this.snapshot());return;}if(this.index<this.lines.length-1){this.index++;this.show();return;}this.stop();this.done=true;this.finish();}
 close(){this.stop();this.done=true;}
}
// Only emphasis is supported. All other characters remain text, including HTML.
export function letterTokens(body){
 return String(body??'').split(/(\*\*[^*]+\*\*|\*[^*\n]+\*)/g).filter(Boolean).map(text=>text.startsWith('**')?{tag:'strong',text:text.slice(2,-2)}:text.startsWith('*')&&text.endsWith('*')?{tag:'em',text:text.slice(1,-1)}:{tag:null,text});
}
