import {hash} from './core.js';
import {dayKey} from './time.js';
// Fictional weather, stable for a Virginia calendar day. No location or weather API.
export function weatherForDay(now){const key=dayKey(now),month=Number(key.slice(5,7)),n=hash(key+':sky')%100;if(n<13)return month===12||month<=2?'snow':'rain';if(n<23)return 'wind';if(n<29)return 'rainbow';if(n<35)return 'petals';if(n<39)return 'fireflies';return 'clear';}
