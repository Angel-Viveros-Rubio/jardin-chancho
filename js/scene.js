import {CONFIG} from './config.js';
import {growthAt} from './growth.js';
import {summary,hash} from './core.js';
import {phaseAt} from './time.js';
import {weatherForDay} from './environment.js';

export const WATERING_DURATION_MS=2600;
export function wateringPose(elapsed){
 const progress=Math.max(0,Math.min(1,elapsed/WATERING_DURATION_MS));
 const ease=n=>{n=Math.max(0,Math.min(1,n));return n*n*(3-2*n);};
 const lift=progress<.28?ease(progress/.28):progress>.76?1-ease((progress-.76)/.24):1;
 const tilt=ease((progress-.18)/.16)*(1-ease((progress-.7)/.12));
 const x=107+78*lift,y=255-83*lift,angle=.95*tilt;
 // This is the actual centre of the spout in wateringCan's local coordinates.
 const nozzle={x:x+34*Math.cos(angle)+29*Math.sin(angle),y:y+34*Math.sin(angle)-29*Math.cos(angle)};
 return {x,y,angle,nozzle,pouring:progress>=.35&&progress<=.69,progress};
}

// All positions use a 480 × 320 room. Art and care never share state mutations.
export class GardenScene {
 constructor(canvas){
  this.canvas=canvas;canvas.width=480;canvas.height=320;this.ctx=canvas.getContext('2d');
  this.state=null;this.date=new Date();this.weather='clear';this.weatherUntil=0;
  this.start=performance.now();this.last=0;this.reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches??false;
  this.reaction=null;this.reactionUntil=0;this.sprites={};
  for(const [key,def] of Object.entries(CONFIG.sprites)){const img=new Image();img.src=def.src;this.sprites[key]={img,...def};}
  this.loop=this.loop.bind(this);this.raf=requestAnimationFrame(this.loop);
 }
 update(state,now){this.state=state;this.date=new Date(now);this.baseWeather=weatherForDay(now);if(performance.now()>this.weatherUntil)this.weather=this.baseWeather;this.draw(0);}
 setWeather(type,duration=30){this.weather=type;this.weatherUntil=performance.now()+duration*1000;}
 react(type){this.reaction=type;this.reactionStart=performance.now();this.reactionUntil=this.reactionStart+(type==='water'?WATERING_DURATION_MS:2200);}
 sprite(key,x,y,scale=1,t=0){const a=this.sprites[key];if(!a?.img.complete||!a.img.naturalWidth)return false;const f=Math.floor(t*(a.fps??4))%(a.frames??1);this.ctx.drawImage(a.img,f*a.width,0,a.width,a.height,Math.round(x-a.width*scale*(a.anchor?.[0]??.5)),Math.round(y-a.height*scale*(a.anchor?.[1]??1)),a.width*scale,a.height*scale);return true;}
 loop(t){if(!document.hidden&&t-this.last>(this.reduced?1000:65)){this.last=t;if(t>this.weatherUntil)this.weather=this.baseWeather??'clear';this.draw(this.reduced?0:(t-this.start)/1000);}this.raf=requestAnimationFrame(this.loop);}
 close(){cancelAnimationFrame(this.raf);}
 rect(x,y,w,h,color){this.ctx.fillStyle=color;this.ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
 poly(points,color){const c=this.ctx;c.fillStyle=color;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(Math.round(x),Math.round(y)):c.moveTo(Math.round(x),Math.round(y)));c.closePath();c.fill();}
 heart(x,y,s=1,color='#f4c5d7'){for(const [a,b,w,h] of [[0,0,2,2],[3,0,2,2],[-1,1,7,2],[0,3,5,1],[1,4,3,1],[2,5,1,1]])this.rect(x+a*s,y+b*s,w*s,h*s,color);}
 star(x,y,s=1,color='#eac181'){this.rect(x,y-3*s,s,7*s,color);this.rect(x-3*s,y,7*s,s,color);this.rect(x-s,y-s,3*s,3*s,color);}
 draw(t){
  if(!this.ctx||!this.state)return;
  const c=this.ctx;c.imageSmoothingEnabled=false;c.globalAlpha=1;
  const phase=phaseAt(this.date),night=phase==='noche'||phase==='madrugada',dusk=phase==='atardecer'||phase==='amanecer';
  const dark=phase==='madrugada';
  const p=night?{wall:'#393449',stripe:'#454056',trim:'#615267',wood:'#805849',edge:'#b48169',shade:'#513e44',sky:'#20263f',far:'#454b71',near:'#343e61',leaf:'#5c815e',glow:'#eac181'}:dusk?{wall:'#66516b',stripe:'#745b76',trim:'#957783',wood:'#986951',edge:'#c99879',shade:'#64474d',sky:'#bc899f',far:'#736580',near:'#565974',leaf:'#789664',glow:'#f7cda0'}:{wall:'#6b8877',stripe:'#769480',trim:'#9aa886',wood:'#987455',edge:'#cba37c',shade:'#665449',sky:'#9ec9cf',far:'#7a9d9a',near:'#577e7b',leaf:'#789e68',glow:'#fff0dc'};
  const g=growthAt(this.date,this.state.settings),s=summary(this.state,this.date);
  const reaction=performance.now()<this.reactionUntil?this.reaction:null;
  this.rect(0,0,480,320,p.wall);
  for(let x=5;x<480;x+=14){this.rect(x,0,2,245,p.stripe);this.rect(x+3,0,1,245,p.trim);}
  // Wallpaper has tiny leaves, not a flat wash.
  for(let x=17;x<480;x+=39)for(let y=13;y<235;y+=42){this.rect(x,y,1,8,p.trim);this.rect(x-3,y+1,3,2,p.trim);this.rect(x+1,y+5,3,2,p.trim);}
  this.rect(0,0,480,9,p.shade);this.rect(0,9,480,3,p.edge);this.rect(0,12,480,4,p.wood);
  this.rect(8,18,5,222,p.shade);this.rect(14,18,2,222,p.trim);this.rect(465,18,6,222,p.shade);
  // Window and its landscape are clipped to the glass, including all weather.
  this.rect(102,29,280,204,p.shade);this.rect(107,33,270,195,p.wood);this.rect(113,38,258,184,p.edge);
  c.save();c.beginPath();c.rect(119,43,246,174);c.clip();
  this.rect(119,43,246,174,p.sky);
  if(!this.sprite(night?'sky-night':dusk?'sky-dusk':'sky-day',242,217,1,t)){
   for(let j=0;j<7;j++)this.rect(119,43+j*25,246,25,night?['#20263f','#242b49','#2a3353','#303b5b','#384866','#43526d','#57617b'][j]:dusk?['#777391','#a0829f','#c08d9f','#db9d9f','#edb09e','#efc5a4','#eed6b7'][j]:['#94bdc9','#9ecbd1','#acd5d6','#b9ddd8','#c9e3d7','#d9e9d6','#e3ecd7'][j]);
  }
  for(let i=0;i<(night?42:10);i++){const x=124+hash('star-x'+i)%233,y=49+hash('star-y'+i)%112;if(i%9===0)this.star(x,y,1,night?'#f6e6bb':'#fff0dc');else this.rect(x,y,1,1,night?'#b8bbcf':'#f9e8c8');}
  this.cloud(128+(t*.8)%220,74,p,night);this.cloud(261+(t*.45)%180,108,p,night);
  if(!this.sprite(night?'moon':'sun',326,93,1,t)){
   if(night){this.rect(315,61,19,25,'#f6dfad');this.rect(311,65,27,17,'#f6dfad');this.rect(324,59,17,16,p.sky);this.rect(321,62,3,9,p.sky);this.rect(313,70,3,8,'#fff0dc');}
   else{this.rect(312,64,26,22,'#eac181');this.rect(316,60,18,30,'#eac181');this.rect(317,66,15,14,'#f8ddb0');}
  }
  if(g.complete){if(!this.sprite('sun',274,96,1,t)){this.rect(265,70,18,20,'#f1bc80');this.rect(261,74,26,12,'#f6d4a1');}}
  this.poly([[112,184],[134,166],[152,166],[152,152],[174,152],[174,136],[189,136],[189,145],[209,145],[209,160],[233,160],[233,173],[257,173],[257,155],[278,155],[278,141],[301,141],[301,153],[323,153],[323,170],[347,170],[375,151],[375,224],[112,224]],p.far);
  this.poly([[112,205],[135,190],[163,190],[163,180],[181,180],[181,191],[213,191],[240,204],[268,187],[292,187],[292,177],[314,177],[314,186],[340,186],[340,198],[370,180],[370,225],[112,225]],p.near);
  for(let x=127;x<367;x+=25){this.rect(x,194,3,25,night?'#2c394b':'#496e64');this.poly([[x-8,207],[x+1,184],[x+10,207]],night?'#2c394b':'#496e64');}
  if(!night&&phase==='amanecer')for(let i=0;i<3;i++){const x=164+i*21+Math.sin(t)*4,y=109-i*6;this.rect(x,y,3,1,'#72777b');this.rect(x-2,y-2,2,1,'#72777b');this.rect(x+3,y-2,2,1,'#72777b');}
  this.windowWeather(t,night);
  this.sprite('landscape',242,217,1,t);
  c.restore();
  // Frame, light reflections, and patterned velvet curtains.
  this.rect(117,42,3,177,p.wood);this.rect(363,42,4,179,p.shade);this.rect(238,42,5,178,p.wood);this.rect(239,42,1,178,p.edge);
  this.rect(119,127,246,5,p.wood);this.rect(119,127,246,1,p.edge);
  this.rect(110,219,265,7,p.edge);this.rect(105,226,276,7,p.wood);this.rect(102,232,282,5,p.shade);
  c.globalAlpha=.12;this.poly([[128,45],[144,45],[198,216],[184,216]],'#fff0dc');c.globalAlpha=1;
  this.curtain(89,28,false,p);this.curtain(357,28,true,p);
  this.rect(81,24,320,5,p.shade);this.rect(82,22,319,2,p.edge);this.star(82,24,1,'#eac181');this.star(399,24,1,'#eac181');
  // A little shelf, handwritten note, candle and trailing plant fill the room.
  this.rect(26,119,52,5,p.edge);this.rect(23,124,59,5,p.wood);this.rect(29,129,3,7,p.shade);this.rect(70,129,3,7,p.shade);
  this.rect(44,91,19,27,'#a67573');this.rect(42,90,23,5,'#cea091');
  for(let i=0;i<9;i++){const x=51+Math.sin(i*1.3)*13,y=83-i*4;this.leaf(x,y,i%2?1:-1,8,night?'#57785a':'#8caa72',p);}
  this.rect(26,103,8,16,'#edcf9e');this.rect(28,100,3,4,'#f5dea0');this.rect(28,97,2,4,'#f9e6bd');
  this.rect(410,62,39,48,p.shade);this.rect(412,64,35,44,'#e9d6b2');this.rect(415,67,29,37,'#f7e7cb');this.heart(425,76,1.7,'#bb7c88');
  this.rect(418,92,20,1,'#c3ad94');this.rect(421,96,15,1,'#c3ad94');this.rect(424,60,12,5,'#a69b80');
  // Vines hug the room instead of floating in front of the plant.
  for(let i=0;i<16;i++){const x=453+Math.sin(i*.7)*5,y=17+i*12;this.rect(x,y,2,14,'#4d6d55');this.leaf(x,y+6,i%2?1:-1,7,p.leaf,p);}
  // String lights with individual cords and pixel glass.
  for(let i=0;i<13;i++){const x=30+i*34,y=26+Math.round(Math.sin(i/12*Math.PI)*10);this.rect(x,y,35,1,'#655956');this.rect(x+14,y,1,7,'#655956');this.rect(x+12,y+7,5,6,'#eac181');this.rect(x+13,y+8,2,3,'#fff0dc');if(night||dusk){c.globalAlpha=.09;this.rect(x+7,y+3,16,17,'#ffdb99');c.globalAlpha=1;}}
  // Window light lands on the table as a broad stepped shaft.
  c.globalAlpha=night?.07:.12;this.poly([[127,135],[353,135],[405,263],[77,263]],p.glow);c.globalAlpha=1;
  this.table(p,t);
  this.tablePlant(26,264,p,t);
  if(reaction!=='water'||this.reduced)this.wateringCan(107,255,p,t,false);
  this.sprayBottle(417,259,p,reaction==='spray');
  const unread=this.state.events.filter(e=>this.state.receipts[e.id]&&!this.state.receipts[e.id].opened_at).length;
  this.envelope(64,266,p,t,unread);
  this.jar(353,262,p,s.hugs,t);
  const vp=g.complete&&this.bloomStart&&!this.reduced?0.84+.16*Math.min(1,(performance.now()-this.bloomStart)/6500):g.progress;
  // Base and pot are always full size, including on day zero.
  this.rect(190,264,99,5,night?'#463c40':'#765b51');
  if(!this.sprite('pot-'+this.state.equipped.pot,240,268,1,t)&&!this.sprite('pot',240,268,1,t))this.pot(240,268,p,s.today.watered);
  const shake=reaction==='pet'?Math.sin((performance.now()-this.reactionStart)/70)*2:0;
  if(!this.sprite('plant-'+g.stage,240+shake,221,.85+.15*g.progress,t)&&!this.sprite('plant',240+shake,221,.85+.15*g.progress,t))this.plant(240+shake,220,vp,t,s.hydration<40,p,reaction);
  this.ornament(this.state.equipped.ornament,p,t);
  // Only dark leaf bugs participate in spray care. Ambient friends are separate.
  for(let i=0;i<Math.max(0,s.today.bugs-s.today.cleared);i++){const x=225+i*12+Math.sin(t+i)*3,y=203-g.progress*72+i*6;if(!this.sprite(i%2?'beetle':'aphid',x,y,1,t)){this.rect(x,y,5,4,i%2?'#7a4e65':'#475f48');this.rect(x+1,y-1,1,6,'#2d4140');this.rect(x-1,y+1,7,1,'#2d4140');}}
  if(reaction==='water')this.waterEffect(t,p);
  if(reaction==='spray')for(let i=0;i<18;i++){const a=(performance.now()-this.reactionStart)/50,x=370-a*2-i*2,y=185+Math.sin(i)*22;if(x>222)this.rect(x,y,2,2,'#d6e4bf');}
  if(reaction==='pet')for(let i=0;i<5;i++){const a=(performance.now()-this.reactionStart)/50;this.heart(219+i*9,172-a+i%2*9,1,'#f4c5d7');}
  if(night||this.weather==='fireflies')for(let i=0;i<12;i++){const x=63+hash('fire'+i)%350+Math.sin(t*.5+i)*5,y=157+hash('firey'+i)%112+Math.cos(t+i)*4;if(!this.sprite('firefly',x,y,1,t)){this.rect(x,y,2,2,'#f4dc9b');if(i%3===0){c.globalAlpha=.2;this.rect(x-1,y-1,4,4,'#eac181');c.globalAlpha=1;}}}
  if(!night)this.butterfly(324+Math.sin(t*.35)*26,174+Math.cos(t*.6)*10,t,'#e6b0c7');
  if(!this.sprite('ladybug',389,260,1,t)){this.rect(386,255,6,4,'#c28583');this.rect(389,255,1,4,'#574953');}
  // Soft room-wide night vignette is stepped to preserve pixel edges.
  if(night){c.globalAlpha=dark?.18:.09;this.rect(0,0,21,320,'#181e34');this.rect(459,0,21,320,'#181e34');this.rect(0,304,480,16,'#181e34');c.globalAlpha=1;}
 }
 cloud(x,y,p,night){if(this.sprite('cloud',x,y,1,0))return;const color=night?'#64708a':'#eef0dd';this.rect(x,y,36,5,color);this.rect(x+5,y-5,22,5,color);this.rect(x-5,y+5,45,4,color);}
 curtain(x,y,right,p){
  if(this.sprite(right?'curtain-right':'curtain-left',x+16,223,1,0))return;
  const colors=phaseAt(this.date)==='mañana'||phaseAt(this.date)==='tarde'?['#b98691','#d49ba4','#e6b2b8','#946b80']:['#a67b90','#be90a0','#d5a1ad','#805f7a'];
  this.poly(right?[[x,y],[x+34,y],[x+34,y+193],[x+11,y+193],[x+6,y+165],[x+10,y+112],[x+17,y+64]]:[[x,y],[x+34,y],[x+17,y+64],[x+24,y+112],[x+28,y+165],[x+23,y+193],[x,y+193]],colors[0]);
  for(let i=0;i<5;i++){const xx=x+3+i*6;this.rect(xx,y+3,2,65,colors[i%2?1:3]);this.rect(xx,y+139,2,49,colors[i%2?3:1]);}
  this.rect(x+2,y+188,29,4,colors[2]);this.rect(x+4,y+113,24,4,'#eac181');this.rect(x+11,y+116,4,10,'#eac181');
  for(let i=0;i<7;i++){this.rect(x+3+i*4,y+3,2,3,colors[2]);}
 }
 table(p,t){
  this.rect(0,245,480,9,p.edge);this.rect(0,254,480,10,p.wood);this.rect(0,264,480,6,p.shade);this.rect(0,270,480,50,p.wood);
  for(let i=0;i<95;i++){const x=hash('wood'+i)%480,y=247+hash('woody'+i)%9;this.rect(x,y,3+hash('len'+i)%13,1,i%2?p.edge:p.wood);}
  for(let x=0;x<480;x+=80){this.rect(x,270,2,50,p.shade);this.rect(x+3,272,1,47,p.edge);}
  this.rect(137,283,207,28,p.shade);this.rect(140,286,201,22,p.edge);this.rect(143,288,195,17,p.wood);this.rect(229,294,23,5,p.shade);this.rect(231,294,19,2,'#cba878');
  this.rect(8,314,464,6,p.shade);
 }
 pot(x,y,p,wet){
  const moon=this.state.equipped.pot==='moon-pot';const base=moon?'#a797bd':'#b97960',light=moon?'#c1b1d4':'#d9a187',shade=moon?'#78658d':'#8d554d';
  // A closed base and a visible saucer keep the pot separate from the table edge.
  this.rect(x-48,y+3,96,3,p.shade);
  this.poly([[x-45,y-3],[x+45,y-3],[x+48,y+2],[x+42,y+6],[x-42,y+6],[x-48,y+2]],shade);
  this.rect(x-43,y-2,86,3,light);this.rect(x-39,y+2,78,2,base);
  this.poly([[x-44,y-42],[x+44,y-42],[x+33,y-3],[x+28,y+1],[x-28,y+1],[x-33,y-3]],shade);
  this.poly([[x-40,y-41],[x+39,y-41],[x+29,y-5],[x+25,y-2],[x-26,y-2],[x-30,y-6]],base);
  this.poly([[x-37,y-39],[x-30,y-39],[x-24,y-7],[x-28,y-7]],light);
  this.poly([[x+33,y-39],[x+39,y-39],[x+29,y-5],[x+25,y-3],[x+24,y-7]],shade);
  this.rect(x-48,y-49,96,9,shade);this.rect(x-47,y-50,94,5,light);
  this.rect(x-42,y-49,84,4,wet?'#4e3e3b':'#6f5147');
  for(let i=0;i<18;i++)this.rect(x-36+(i*13)%72,y-50+i%2,2,1,wet?'#79624d':'#a07c56');
  this.rect(x-47,y-44,94,3,base);this.rect(x-46,y-44,92,1,light);
  this.heart(x-4,y-33,1.4,'#f6dac7');
  this.pixelText('R + C',x-13,y-13,1,shade);this.pixelText('R + C',x-14,y-14,1,'#fff0dc');
 }
 plant(x,y,progress,t,droop,p,reaction){
  const H=24+Math.pow(progress,.7)*112,sway=this.reduced?0:Math.sin(t*1.2)*2;
  this.rect(x-1,y-H,4,H,'#405f49');this.rect(x+1,y-H+2,2,H-2,'#789e68');
  const n=2+Math.floor(progress*7);
  for(let i=0;i<n;i++){const side=i%2?1:-1,yy=y-8-i*(H-16)/Math.max(1,n-1),size=10+progress*20;this.leaf(x+sway,yy,side,size,i%2?'#789e68':'#93b37e',p,droop);}
  if(progress<.04){this.rect(x-6,y-4,12,5,'#be9563');this.rect(x-4,y-6,8,4,'#e1bb82');this.rect(x,y-5,1,4,'#886948');}
  if(progress>=.65){const xx=x+sway,yy=y-H,b=Math.max(0,(progress-.84)/.16);this.rect(xx-7,yy-9,15,19,'#916480');this.rect(xx-5,yy-12,11,19,'#d996ac');this.rect(xx-3,yy-10,3,12,'#f4c5d7');this.leaf(xx,yy+10,-1,9,'#405f49',p);
   if(b>0){const inner=9+b*12;this.rect(xx-inner,yy-inner,inner*2,inner*2,'#d996ac');for(let i=0;i<8;i++){const a=i*Math.PI/4,r=9+b*18,px=Math.round(xx+Math.cos(a)*r),py=Math.round(yy+Math.sin(a)*r);this.rect(px-9,py-8,18,16,'#af7898');this.rect(px-11,py-5,22,10,'#af7898');this.rect(px-8,py-8,16,13,i%2?'#e6aac0':'#f4c5d7');this.rect(px-9,py-4,18,8,i%2?'#d996ac':'#edbad0');this.rect(px-5,py-7,9,3,'#f8d5df');}
    this.rect(xx-9,yy-9,18,18,'#b58e56');this.rect(xx-8,yy-8,16,16,'#eac181');this.rect(xx-6,yy-6,10,9,'#f6dba0');this.rect(xx-3,yy-3,4,5,'#d3a15f');}
  }
 }
 leaf(x,y,side,size,color,p,droop=false){const d=droop?4:0,h=Math.max(5,size*.5);this.poly([[x,y],[x+side*5,y-h/2],[x+side*(size-5),y-h+d],[x+side*size,y-h+d],[x+side*(size-2),y-2+d],[x+side*(size*.6),y+3+d],[x+side*4,y+2]],'#405f49');this.poly([[x+side*5,y-1],[x+side*(size*.6),y-h+3+d],[x+side*(size-2),y-h+2+d],[x+side*(size-3),y-2+d],[x+side*7,y+1+d]],color);this.rect(x+side*(size/2),y-h/3,Math.max(2,size/4),1,'#b5c68e');}
 wateringCan(x,y,p,t,active){
  if(this.sprite('watering-can',x,y,1,t))return;
  this.rect(x-18,y-22,29,22,'#557b7a');this.rect(x-16,y-24,25,4,'#a2beb0');this.rect(x-16,y-19,6,16,'#7da398');this.rect(x-8,y-17,15,12,'#67908a');
  this.poly([[x+10,y-19],[x+29,y-30],[x+33,y-26],[x+12,y-7]],'#6d9b91');this.rect(x+28,y-33,7,9,'#b6c9ad');this.rect(x+31,y-32,5,6,'#7ca99b');
  this.rect(x-25,y-24,8,4,'#94b2a0');this.rect(x-28,y-20,4,13,'#94b2a0');this.rect(x-25,y-8,8,4,'#94b2a0');this.rect(x-12,y-29,16,4,'#506d70');this.rect(x-15,y-4,25,4,'#446669');
  this.heart(x-8,y-15,.7,'#e5c3bc');
 }
 sprayBottle(x,y,p,active){if(this.sprite('spray-bottle',x,y,1,0))return;this.rect(x-8,y-29,18,27,'#9982a4');this.rect(x-5,y-33,12,7,'#c4b0c3');this.rect(x-5,y-42,20,6,'#dbb6c6');this.rect(x+9,y-40,8,3,'#8f788e');this.rect(x-3,y-35,3,5,'#b59cb5');this.rect(x-6,y-23,14,14,'#edddbf');this.leaf(x,y-11,1,7,'#789e68',p);this.rect(x-6,y-27,3,23,'#bba4ba');}
 envelope(x,y,p,t,unread){if(this.sprite('mailbox',x,y,1,t))return;this.rect(x-23,y-15,44,16,'#b79478');this.rect(x-22,y-18,44,16,'#f5dfb6');this.poly([[x-21,y-17],[x,y-5],[x+20,y-17]],'#d1b68f');this.poly([[x-20,y-17],[x,y-7],[x+19,y-17]],'#ffebc8');this.rect(x-2,y-8,6,5,'#c58292');this.heart(x-1,y-8,.6,'#d996ac');if(unread){this.star(x+24,y-20+Math.sin(t*2)*2,1,'#f6e2b0');this.star(x-23,y-30,1,'#eac181');}}
 jar(x,y,p,hugs,t){if(this.sprite('jar',x,y,1,t))return;this.rect(x-18,y-53,37,48,'#82898c');this.rect(x-21,y-49,43,39,'#82898c');this.rect(x-19,y-48,39,37,'#c0baa4');this.rect(x-17,y-48,35,35,'#ada98e');this.rect(x-16,y-47,3,29,'#ecdec0');this.rect(x+15,y-44,2,29,'#dcd4b5');this.rect(x-17,y-12,33,3,'#eee0ba');this.rect(x-17,y-58,35,5,'#d6b786');this.rect(x-20,y-61,41,4,'#f0d6a4');this.rect(x-15,y-62,30,1,'#fff0dc');for(let i=0;i<Math.min(9,Math.max(3,hugs));i++)this.heart(x-9+(i%3)*9,y-23-Math.floor(i/3)*10,1,i%2?'#e9c5b4':'#ce929d');this.rect(x-8,y-43,18,2,'#efe1b7');}
 tablePlant(x,y,p,t){this.rect(x-13,y-23,27,22,'#b58b9a');this.rect(x-15,y-26,31,5,'#d6afba');for(let i=0;i<5;i++){this.leaf(x,y-28-i*5,i%2?1:-1,10,'#7e9a71',p);}this.rect(x-7,y-18,2,2,'#e9c4c5');this.rect(x+6,y-11,2,2,'#e9c4c5');}
 waterEffect(t,p){
  if(this.reduced){this.rect(235,217,3,1,'#bddde1');this.rect(245,218,3,1,'#bddde1');return;}
  const elapsed=performance.now()-this.reactionStart,pose=wateringPose(elapsed),c=this.ctx;
  c.save();c.translate(pose.x,pose.y);c.rotate(pose.angle);this.wateringCan(0,0,p,t,true);c.restore();
  if(!pose.pouring)return;
  for(let i=0;i<12;i++){
   const f=(elapsed/420+i/12)%1;
   const x=pose.nozzle.x+(240-pose.nozzle.x)*f;
   const y=pose.nozzle.y+(218-pose.nozzle.y)*f*f;
   this.rect(x,y,2,Math.min(3,219-y),'#a6d9e6');
  }
  for(let i=0;i<3;i++)this.rect(232+i*7,217+(i%2),3,1,'#bddde1');
 }
 butterfly(x,y,t,color){if(this.sprite('visitor-butterfly',x,y,1,t))return;const wide=Math.sin(t*7)>0?8:4;this.rect(x-wide,y-5,wide,9,'#ba8ea8');this.rect(x+2,y-5,wide,9,'#ba8ea8');this.rect(x-wide+1,y-4,wide-2,6,color);this.rect(x+3,y-4,wide-2,6,color);this.rect(x,y-2,2,9,'#66556c');this.rect(x-2,y-7,1,3,'#66556c');this.rect(x+3,y-7,1,3,'#66556c');}
 windowWeather(t,night){if(['rain','snow','wind','petals'].includes(this.weather))for(let i=0;i<38;i++){const x=119+(hash('wx'+i)%246+t*(this.weather==='wind'?18:4))%246,y=43+(hash('wy'+i)%174+t*(this.weather==='rain'?50:8))%174;if(!this.sprite(this.weather==='rain'?'raindrop':this.weather==='snow'?'snowflake':this.weather==='petals'?'petal':'wind-particle',x,y,1,t))this.rect(x,y,this.weather==='wind'?5:2,this.weather==='rain'?5:2,this.weather==='rain'?'#b3d4df':this.weather==='petals'?'#e4b8ce':'#e8e4d3');}if(this.weather==='rainbow'&&!this.sprite('rainbow',244,183,1,t)){const c=this.ctx;c.globalAlpha=.5;for(let i=0;i<5;i++){c.strokeStyle=['#d996ac','#e5b193','#eac181','#a6bd8c','#9abdc6'][i];c.lineWidth=3;c.beginPath();c.arc(244,184,76-i*4,Math.PI,0);c.stroke();}c.globalAlpha=1;}}
 ornament(id,p,t){if(id==='fairy-lights'){if(!this.sprite(id,240,274,1,t))for(let i=0;i<9;i++)this.star(184+i*14,271+Math.round(Math.sin(i)*2),.6,i%2?'#eac181':'#f4c5d7');}if(id==='pebbles'&&!this.sprite(id,240,269,1,t)){this.rect(181,266,9,3,'#ac9c8d');this.rect(291,264,11,4,'#9e9592');}if(id==='craft-block'&&!this.sprite(id,308,263,1,t)){this.rect(300,245,18,18,'#976f53');this.rect(300,243,18,5,'#89a46e');this.rect(302,249,5,3,'#bc9169');this.rect(311,255,4,4,'#77583f');}if(id==='terraria-star'&&!this.sprite(id,309,262,1,t))this.star(309,253,2,'#eac181');if(id==='clover'&&!this.sprite(id,308,264,1,t)){for(const [dx,dy]of [[0,0],[5,0],[0,5],[5,5]])this.rect(302+dx,246+dy,5,5,'#789e68');this.rect(306,255,2,8,'#405f49');}if(id==='rack-chancho'&&!this.sprite(id,240,269,1,t)){this.pal(179,264,'#bd986c');this.pal(305,264,'#969b9e');}}
 pal(x,y,color){this.rect(x-7,y-16,15,12,color);this.rect(x-8,y-22,5,8,color);this.rect(x+4,y-22,5,8,color);this.rect(x-5,y-4,11,5,color);this.rect(x-3,y-12,2,2,'#413b46');this.rect(x+4,y-12,2,2,'#413b46');this.rect(x,y-8,3,2,'#d996ac');}
 pixelText(text,x,y,scale,color){const font={A:['01110','10001','10001','11111','10001','10001','10001'],E:['11111','10000','10000','11110','10000','10000','11111'],R:['11110','10001','10001','11110','10100','10010','10001'],C:['01111','10000','10000','10000','10000','10000','01111'],'+':['00000','00100','00100','11111','00100','00100','00000'],' ':['00000']};for(const ch of text){const rows=font[ch]??font[' '];for(let yy=0;yy<rows.length;yy++)for(let xx=0;xx<rows[yy].length;xx++)if(rows[yy][xx]==='1')this.rect(x+xx*scale,y+yy*scale,scale,scale,color);x+=6*scale;}}
}
