import {test} from 'node:test';import assert from 'node:assert/strict';import {tierProgress,chaseLine,weekWindow,record} from '../public/ranks.js';
const tiers=[['Bronze',0],['Silver',900],['Gold',1000],['Platinum',1100],['Diamond',1200],['Master',1300]].map(([name,floor])=>({name,floor}));
test('tier bar counts points to the next tier and marks the 25-point safe zone',()=>{
 const p=tierProgress(1254,'Diamond',tiers,25);assert.equal(p.next,'Master');assert.equal(p.toNext,46);assert.equal(p.inSafe,false);assert.ok(Math.abs(p.safe-25/125)<1e-9);assert.ok(Math.abs(p.fill-79/125)<1e-9);
 const held=tierProgress(1188,'Diamond',tiers,25);assert.equal(held.inSafe,true);assert.equal(held.below,'Platinum');assert.equal(held.dropIn,13);
 assert.equal(tierProgress(1350,'Master',tiers).top,true);
 const low=tierProgress(700,'Bronze',tiers);assert.equal(low.fill,0);assert.equal(low.safe,0);assert.equal(low.toNext,200);});
test('chase line names the gap to the friend above, and stays quiet without a place',()=>{
 const rows=[{name:'Ana',points:20,position:1},{name:'Ben',points:17,position:2,you:true},{name:'Cy',points:9,position:3}];
 assert.equal(chaseLine(rows),'4 points to pass Ana');
 assert.equal(chaseLine([{name:'Ana',points:20,position:1,you:true},{name:'Ben',points:3,position:2}]),'You lead');
 assert.equal(chaseLine([{name:'Ana',points:20,position:1,you:true,tied:true},{name:'Ben',points:20,position:1,tied:true}]),'Tied for first');
 assert.equal(chaseLine([{name:'Ana',points:20,position:1},{name:'Ben',points:4,position:null,you:true}]),'');});
test('week window shows real dates and the reset',()=>{
 assert.equal(weekWindow('2026-12-07','2026-12-13','2026-12-10'),'Dec 7–13 · resets in 4 days');
 assert.equal(weekWindow('2026-12-28','2027-01-03','2027-01-02'),'Dec 28–Jan 3 · resets tomorrow');
 assert.equal(weekWindow('2026-12-07','2026-12-13','2026-12-13'),'Dec 7–13 · last day');
 assert.equal(record({wins:6,draws:0,losses:2}),'6W 0D 2L');});
