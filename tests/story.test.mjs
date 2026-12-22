import test from 'node:test';
import assert from 'node:assert/strict';
import {plantSurprise,TypewriterSequence,introLines,letterTokens} from '../js/story.js';
import {initialState,tick} from '../js/core.js';
import {virginiaToISO} from '../js/time.js';

const gift={id:'chapter',type:'letter',status:'sent',delivery:'next_visit',due_at:'2026-12-23T05:00:00.000Z',payload:{plant_intro:['Primera frase.','Segunda frase.','Tengo algo para ti.']}};
test('the chapter unlocks on a player visit from midnight in Virginia, exactly once',()=>{
 assert.equal(virginiaToISO('2026-12-23T00:00'),gift.due_at);
 const state=initialState(new Date('2026-12-22T17:00Z'),false);state.profile={role:'player'};state.events.push(structuredClone(gift));
 tick(state,new Date('2026-12-23T04:59:59Z'),{visit:true});assert.equal(plantSurprise(state),null);
 tick(state,new Date(gift.due_at));assert.equal(plantSurprise(state),null);
 tick(state,new Date(gift.due_at),{visit:true});assert.equal(plantSurprise(state).id,'chapter');
 const receipt=structuredClone(state.receipts.chapter);tick(state,new Date('2026-12-24T12:00Z'),{visit:true});assert.deepEqual(state.receipts.chapter,receipt);
 state.profile.role='admin';assert.equal(plantSurprise(state),null);
 state.profile.role='player';state.receipts.chapter.opened_at=gift.due_at;assert.equal(plantSurprise(state),null);
});
test('advancing finishes typing before changing lines and only receives after the last line',()=>{
 let tick,frame,received=0,cancelled=0;
 const sequence=new TypewriterSequence(['Hola 💚','Una carta'],{schedule:fn=>(tick=fn,1),cancel:()=>cancelled++,render:value=>frame=value,finish:()=>received++});
 sequence.start();tick();assert.equal(frame.text,'H');sequence.advance();assert.equal(frame.text,'Hola 💚');assert.equal(frame.index,0);
 sequence.advance();assert.equal(frame.index,1);assert.equal(received,0);sequence.advance();assert.equal(frame.text,'Una carta');assert.equal(received,0);
 sequence.advance();sequence.advance();assert.equal(received,1);assert.ok(cancelled>=2);
});
test('closing a sequence cancels typing without receiving; reduced motion retains manual pacing',()=>{
 let received=0,cancelled=0,frame;
 const sequence=new TypewriterSequence(['Pendiente'],{schedule:()=>4,cancel:()=>cancelled++,finish:()=>received++});sequence.start();sequence.close();sequence.advance();assert.equal(received,0);assert.equal(cancelled,1);
 const reduced=new TypewriterSequence(['Uno','Dos'],{reduced:()=>true,schedule:()=>assert.fail('No animation with reduced motion'),render:value=>frame=value,finish:()=>received++});
 reduced.start();assert.equal(frame.text,'Uno');reduced.advance();assert.equal(frame.text,'Dos');assert.equal(received,0);reduced.advance();assert.equal(received,1);
});
test('chapter emphasis preserves paragraphs and treats HTML as literal text',()=>{
 const tokens=letterTokens('Hola\n\n**amor** y *cariño* <img src=x onerror=evil()>');
 assert.deepEqual(tokens,[{tag:null,text:'Hola\n\n'},{tag:'strong',text:'amor'},{tag:null,text:' y '},{tag:'em',text:'cariño'},{tag:null,text:' <img src=x onerror=evil()>'}]);
 assert.deepEqual(introLines({payload:{plant_intro:['Bien',{}]}}),[]);
 assert.deepEqual(introLines({payload:{plant_intro:[]}}),[]);
});
test('browser timer functions keep their global receiver rather than the sequence instance',t=>{
 let callback,frame;
 t.mock.method(globalThis,'setInterval',function(fn){assert.ok(this===undefined||this===globalThis);callback=fn;return 7;});
 t.mock.method(globalThis,'clearInterval',function(id){assert.ok(this===undefined||this===globalThis);assert.equal(id,7);});
 const sequence=new TypewriterSequence(['A'],{render:value=>frame=value});sequence.start();callback();assert.equal(frame.text,'A');sequence.advance();
});
