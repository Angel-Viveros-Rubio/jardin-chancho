export class DialogueView {
 constructor(root,{reduced=()=>globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches??false}={}){
  this.root=root;this.text=root.querySelector('#dialogue-text');this.accessible=root.querySelector('#dialogue-accessible');this.reduced=reduced;this.full='';
  root.querySelector('#complete-dialogue')?.addEventListener('click',()=>this.complete());
 }
 show(message,{restAfter=18000}={}){clearInterval(this.timer);clearTimeout(this.rest);this.full=message;this.root.classList.remove('resting');if(this.accessible)this.accessible.textContent=message;let count=0;this.text.textContent='';
  this.root.querySelector('#speaking-indicator')?.removeAttribute('hidden');
  if(this.reduced())this.complete();else this.timer=setInterval(()=>{count+=1;this.text.textContent=message.slice(0,count);if(count>=message.length){clearInterval(this.timer);this.root.querySelector('#speaking-indicator')?.setAttribute('hidden','');}},22);
  if(restAfter)this.rest=setTimeout(()=>{this.complete();this.root.classList.add('resting');},restAfter);
 }
 complete(){clearInterval(this.timer);this.text.textContent=this.full;this.root.querySelector('#speaking-indicator')?.setAttribute('hidden','');}
 close(){clearInterval(this.timer);clearTimeout(this.rest);}
}
