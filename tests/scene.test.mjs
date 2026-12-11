import test from 'node:test';import assert from 'node:assert/strict';
import {GardenScene,wateringPose,WATERING_DURATION_MS} from '../js/scene.js';import {initialState,tick} from '../js/core.js';import {weatherForDay} from '../js/environment.js';
test('pixel renderer handles all stages, times and weather with finite coordinates',()=>{
 globalThis.matchMedia=()=>({matches:false});globalThis.requestAnimationFrame=()=>1;globalThis.cancelAnimationFrame=()=>{};globalThis.document={hidden:false};
 let rectangles=0;const ctx={fillRect(...args){assert.ok(args.every(Number.isFinite),JSON.stringify(args));rectangles++;},createLinearGradient(){return {addColorStop(){}};},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){},arc(){},stroke(){},fillText(){},drawImage(){},save(){},restore(){},rect(){},clip(){},translate(){},rotate(){}};
 const scene=new GardenScene({getContext:()=>ctx});
 for(const date of ['2026-12-10','2027-01-01','2027-02-10','2027-04-01','2027-06-01','2027-07-01','2027-09-01','2027-10-01'])for(const hour of [0,6,9,14,18,22]){const now=new Date(date+`T${String(hour).padStart(2,'0')}:00:00Z`),state=initialState(now);tick(state,now);scene.update(state,now);for(const weather of ['clear','rain','snow','wind','petals','rainbow','fireflies']){scene.setWeather(weather);scene.draw(2);}}
 scene.close();assert.ok(rectangles>100000);
});
test('fictional weather is deterministic for each calendar date',()=>{const allowed=new Set(['clear','rain','snow','wind','petals','rainbow','fireflies']);for(let i=0;i<295;i++){const now=new Date(Date.parse('2026-12-10T17:00Z')+i*86400000);assert.equal(weatherForDay(now),weatherForDay(new Date(+now+3600000)));assert.ok(allowed.has(weatherForDay(now)));}});
test('the pot initials contain the pixels of both R and C instead of just a plus sign',()=>{
 const pixels=[];const scene=Object.create(GardenScene.prototype);scene.rect=(...args)=>pixels.push(args);
 scene.pixelText('R + C',0,0,1,'#fff0dc');
 assert.ok(pixels.some(([x])=>x<5),'Missing R');assert.ok(pixels.some(([x])=>x>=24&&x<29),'Missing C');
 assert.ok(pixels.every(([x,y])=>x>=0&&x<29&&y>=0&&y<7));
});
test('a watering cycle returns the same can to the table and pours from above the soil',()=>{
 const first=wateringPose(0),last=wateringPose(WATERING_DURATION_MS);
 assert.deepEqual([first.x,first.y,first.angle],[107,255,0]);assert.deepEqual([last.x,last.y,last.angle],[107,255,0]);
 assert.equal(first.pouring,false);assert.equal(last.pouring,false);
 for(let elapsed=0;elapsed<=WATERING_DURATION_MS;elapsed+=20){const pose=wateringPose(elapsed);if(pose.pouring){assert.ok(pose.nozzle.x>215&&pose.nozzle.x<240);assert.ok(pose.nozzle.y>150&&pose.nozzle.y<210);}}
});
test('watering draws a single moving can rather than leaving a duplicate on the table',()=>{
 globalThis.matchMedia=()=>({matches:false});globalThis.requestAnimationFrame=()=>1;globalThis.cancelAnimationFrame=()=>{};globalThis.document={hidden:false};
 const ctx={fillRect(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){},arc(){},stroke(){},save(){},restore(){},rect(){},clip(){},translate(){},rotate(){}};
 const scene=new GardenScene({getContext:()=>ctx}),now=new Date('2026-12-10T17:00Z'),state=initialState(now);tick(state,now);scene.update(state,now);scene.react('water');
 const cans=[];scene.wateringCan=(...args)=>cans.push(args);scene.draw(0);assert.equal(cans.length,1);scene.close();
});
