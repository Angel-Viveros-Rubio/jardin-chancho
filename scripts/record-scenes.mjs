// Render the real scene to a portable list of drawing commands for offline art review.
// This is not a browser screenshot or a DOM layout test.
import {writeFile,mkdir} from 'node:fs/promises';
import {GardenScene} from '../js/scene.js';
import {initialState,tick} from '../js/core.js';
globalThis.matchMedia=()=>({matches:false});globalThis.requestAnimationFrame=()=>1;globalThis.cancelAnimationFrame=()=>{};globalThis.document={hidden:false};
class RecordedCanvas {
 constructor(){this.ops=[];this.fillStyle='#000000';this.strokeStyle='#000000';this.lineWidth=1;this.globalAlpha=1;this.matrix=[1,0,0,1,0,0];this.stack=[];this.clipBox=null;this.path=[];}
 point(x,y){const [a,b,c,d,e,f]=this.matrix;return [a*x+c*y+e,b*x+d*y+f];}
 polygon(points,color,stroke=false){this.ops.push({kind:stroke?'line':'polygon',points,color,alpha:this.globalAlpha,clip:this.clipBox,width:this.lineWidth});}
 fillRect(x,y,w,h){this.polygon([[x,y],[x+w,y],[x+w,y+h],[x,y+h]].map(p=>this.point(...p)),this.fillStyle);}
 beginPath(){this.path=[];}moveTo(x,y){this.path.push(this.point(x,y));}lineTo(x,y){this.path.push(this.point(x,y));}closePath(){}fill(){this.polygon(this.path,this.fillStyle);}stroke(){this.polygon(this.path,this.strokeStyle,true);}
 rect(x,y,w,h){this.path=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]].map(p=>this.point(...p));}
 clip(){const xs=this.path.map(p=>p[0]),ys=this.path.map(p=>p[1]);this.clipBox=[Math.min(...xs),Math.min(...ys),Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys)];}
 save(){this.stack.push({matrix:[...this.matrix],clip:this.clipBox,fill:this.fillStyle,stroke:this.strokeStyle,alpha:this.globalAlpha,width:this.lineWidth});}
 restore(){const s=this.stack.pop();this.matrix=s.matrix;this.clipBox=s.clip;this.fillStyle=s.fill;this.strokeStyle=s.stroke;this.globalAlpha=s.alpha;this.lineWidth=s.width;}
 translate(x,y){const [a,b,c,d,e,f]=this.matrix;this.matrix=[a,b,c,d,a*x+c*y+e,b*x+d*y+f];}
 rotate(theta){const [a,b,c,d,e,f]=this.matrix,co=Math.cos(theta),si=Math.sin(theta);this.matrix=[a*co+c*si,b*co+d*si,c*co-a*si,d*co-b*si,e,f];}
 arc(x,y,r,start,end){for(let i=0;i<=32;i++){const a=start+(end-start)*i/32;this.path.push(this.point(x+Math.cos(a)*r,y+Math.sin(a)*r));}}
 drawImage(){}fillText(){}
}
await mkdir('test-results/art',{recursive:true});
for(const [name,date,options] of [['dia-semilla','2026-12-10T17:00Z',{}],['noche-semilla','2026-12-10T04:00Z',{}],['dia-floracion','2027-10-01T16:00Z',{}],['noche-floracion','2027-10-02T03:00Z',{}],['riego','2027-05-01T16:00Z',{reaction:'water'}],['carta','2027-05-01T23:00Z',{letter:true}],['insectos','2027-06-01T17:00Z',{bugs:true}],['caricia','2027-08-01T17:00Z',{reaction:'pet'}]]){
 const now=new Date(date),state=initialState(now,!!options.letter);tick(state,now,{visit:true});if(options.bugs){const d=Object.values(state.daily).at(-1);d.bugs=3;d.cleared=0;}const ctx=new RecordedCanvas(),scene=new GardenScene({getContext:()=>ctx});scene.update(state,now);scene.setWeather('clear');if(options.reaction){scene.react(options.reaction);scene.reactionStart-=options.reaction==='water'?1300:500;}ctx.ops=[];scene.draw(2);scene.close();await writeFile(`test-results/art/${name}.json`,JSON.stringify({width:480,height:320,ops:ctx.ops}));
}
console.log('8 escenas reales grabadas para inspección artística sin navegador.');
