import {initialState} from './core.js';
import {growthAt} from './growth.js';
import {GardenScene} from './scene.js';
import {renderClocks} from './clocks.js';

// Never awaits Auth, Storage, a JSON fetch, Supabase, or a shared-state snapshot.
// The neutral visual state is read-only until the chosen adapter confirms data.
export function bootstrapVisuals({canvas,onGrowth=()=>{},onError=()=>{},clock=renderClocks,makeScene=c=>new GardenScene(c),now=()=>new Date(),repeat=setInterval,cancel=clearInterval}={}){
 let time=now,state=initialState(now(),false),scene;
 try{scene=makeScene(canvas);}catch(e){onError(e);}
 function frame(){const date=time();try{clock(date);}catch(e){onError(e);}try{onGrowth(growthAt(date,state.settings),date);if(scene){scene.date=date;if(scene.state!==state)scene.update(state,date);}}catch(e){onError(e);}}
 frame();const timer=repeat(frame,1000);
 return {scene,state,frame,setState(s,getTime=time){state=s;time=getTime;frame();},close(){cancel(timer);scene?.close();}};
}
