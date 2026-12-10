import {CONFIG,STAGES} from './config.js';
import {dayKey,daysBetween} from './time.js';
export function growthAt(date=new Date(), settings={}) {
  const start=settings.startDate??CONFIG.startDate, end=settings.bloomDate??CONFIG.bloomDate;
  const elapsed=daysBetween(start,dayKey(date)), duration=daysBetween(start,end);
  const progress=Math.max(0,Math.min(1,elapsed/Math.max(1,duration)));
  const thresholds=settings.stageThresholds??CONFIG.stageThresholds;
  let stage=0; thresholds.forEach((t,i)=>{if(progress>=t) stage=i;});
  return {progress,percent:progress*100,stage,label:STAGES[stage],elapsed:Math.max(0,elapsed),remaining:Math.max(0,duration-elapsed),since:Math.max(0,elapsed-duration),duration,complete:progress===1};
}
export function weeklyRecords(date,settings={}) {
  const g=growthAt(date,settings),start=Date.parse((settings.startDate??CONFIG.startDate)+'T17:00:00Z');
  return Array.from({length:Math.floor(g.elapsed/7)+1},(_,i)=>({key:`week-${i}`,at:new Date(start+i*7*86400000).toISOString(),progress:growthAt(new Date(start+i*7*86400000),settings).progress,week:i}));
}
