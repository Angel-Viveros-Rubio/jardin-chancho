import test from 'node:test';
import assert from 'node:assert/strict';
import {growthAt,weeklyRecords} from '../js/growth.js';
import {dayKey,partsAt,virginiaToISO,daysBetween} from '../js/time.js';
test('real calendar: 295 days, exact endpoints and clamping',()=>{
 assert.equal(daysBetween('2026-12-10','2027-10-01'),295);
 for(const [iso,p]of [['2026-01-01T18:00Z',0],['2026-12-10T05:00Z',0],['2027-10-01T04:00Z',1],['2028-03-01T18:00Z',1]])assert.equal(growthAt(new Date(iso)).progress,p);
 assert.equal(growthAt(new Date('2027-10-01T03:59:59Z')).remaining,1);
 assert.equal(growthAt(new Date('2027-10-02T05:00Z')).since,1);
});
test('growth advances every calendar day and traverses eight stages',()=>{
 const stages=new Set();let prev=-1;for(let day=0;day<=295;day++){const now=new Date(Date.parse('2026-12-10T17:00Z')+day*86400000);const g=growthAt(now);assert.ok(g.progress>prev);assert.ok(g.progress>=0&&g.progress<=1);prev=g.progress;stages.add(g.stage);}assert.equal(stages.size,8);
});
test('Virginia midnight and daylight saving are honored',()=>{
 assert.equal(dayKey(new Date('2027-03-14T04:59:59Z')),'2027-03-13');assert.equal(dayKey(new Date('2027-03-14T05:00:00Z')),'2027-03-14');
 assert.equal(partsAt(new Date('2027-03-14T06:59:00Z')).hour,'01');assert.equal(partsAt(new Date('2027-03-14T07:00:00Z')).hour,'03');
 assert.equal(partsAt(new Date('2027-07-01T15:00:00Z'),'America/Mexico_City').hour,'09');assert.equal(partsAt(new Date('2027-07-01T15:00:00Z'),'America/New_York').hour,'11');
 assert.equal(growthAt(new Date('2027-03-15T16:00Z')).elapsed-growthAt(new Date('2027-03-14T16:00Z')).elapsed,1);
});
test('scheduled Virginia wall times convert correctly and reject skipped hours',()=>{
 assert.equal(virginiaToISO('2027-01-01T12:30'),'2027-01-01T17:30:00.000Z');assert.equal(virginiaToISO('2027-07-01T12:30'),'2027-07-01T16:30:00.000Z');assert.throws(()=>virginiaToISO('2027-03-14T02:30'));assert.equal(virginiaToISO('2027-11-07T01:30'),'2027-11-07T05:30:00.000Z');
});
test('weekly captures are deterministic and recover missed weeks',()=>{
 const a=weeklyRecords(new Date('2027-04-15T16:00Z'));assert.deepEqual(a,weeklyRecords(new Date('2027-04-15T23:00Z')));assert.equal(a.length,19);assert.equal(a[0].progress,0);assert.ok(a.at(-1).progress<1);
});
