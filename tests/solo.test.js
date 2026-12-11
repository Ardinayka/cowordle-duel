import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {testEnv} from './d1.js';
import worker from '../dist/server/index.js';import {score} from '../public/engine.js';
let calls=0;const word=async(env,body)=>{const r=await worker.fetch(new Request('https://game.test/api/solo/word',{method:'POST',headers:{authorization:'Bearer '+String(++calls).padStart(64,'a'),'content-type':'application/json'},body:JSON.stringify(body)}),env);assert.equal(r.status,200);return r.json();};
const answers=n=>{const t=fs.readFileSync(`server/answers-en-${n}.js`,'utf8');return JSON.parse(t.slice(t.indexOf('['),t.lastIndexOf(']')+1));};
test('scoring works for 4 to 7 letters, including repeated letters',()=>{
 assert.deepEqual(score('crane','crane'),Array(5).fill('exact'));assert.deepEqual(score('abba','baba'),['present','present','exact','exact']);
 assert.deepEqual(score('letter','settle'),['present','exact','exact','exact','present','absent']);assert.equal(score('abandon','kingdom').length,7);});
test('solo words: right length, from the answer list, not one just played, never a current Daily word',async()=>{const env=testEnv();
 for(const len of [4,6,7]){const list=answers(len),allowed=new Set(JSON.parse(fs.readFileSync(`public/words-en-${len}.json`,'utf8')).allowed);assert.ok(list.length>1000);assert.ok(list.every(w=>w.length===len&&allowed.has(w)),'every answer is an allowed guess');const r=await word(env,{len});assert.equal(r.len,len);assert.ok(list.includes(r.word));}
 assert.equal((await word(env,{len:9})).len,5,'unknown lengths fall back to five');
 const batch=await word(env,{len:5,count:10});assert.equal(batch.words.length,10);assert.equal(new Set(batch.words).size,10,'a batch has no repeats');assert.equal(batch.word,batch.words[0]);assert.equal((await word(env,{len:5,count:99})).words.length,12,'at most twelve at a time');
 const six=answers(6),avoid=six.slice(0,40);for(let i=0;i<400;i++)assert.ok(!avoid.includes((await word(env,{len:6,avoid})).word));
 const five=JSON.parse(fs.readFileSync('public/words-en.json','utf8')).answers,today=new Date().toISOString().slice(0,10);
 env.sql.prepare('INSERT INTO daily_puzzles (day,word,created) VALUES (?,?,?)').run(today,five[0],Date.now());
 for(let i=0;i<3000;i++){const w=(await word(env,{len:5,avoid:five.slice(2,40)})).word;assert.equal(w.length,5);assert.notEqual(w,five[0]);}});
const shared=async(env,code)=>worker.fetch(new Request('https://game.test/api/solo/shared',{method:'POST',headers:{authorization:'Bearer '+String(++calls).padStart(64,'a'),'content-type':'application/json'},body:JSON.stringify({code})}),env);
test('a shared Solo code gives a friend the same setup and the same words',async()=>{const env=testEnv();
 const cases=[['regular',{len:5}],['regular',{len:7}],['custom',{len:6,tries:4,blocked:[[0],[],[2,3],[]],lie:true}],['speed',{len:5}],['chain',{len:4}]];
 for(const [kind,setup] of cases){const count={regular:1,custom:1,speed:10,chain:10}[kind];const r=await word(env,{len:setup.len,count,kind,setup});assert.ok(r.code,kind+' gets a code');
  const s=await shared(env,r.code.toLowerCase());assert.equal(s.status,200);const b=await s.json();assert.equal(b.kind,kind);assert.equal(b.setup.len,setup.len);assert.deepEqual(b.words,r.words);if(setup.tries){assert.equal(b.setup.tries,setup.tries);assert.deepEqual(b.setup.blocked,setup.blocked);assert.equal(b.setup.lie,true);}}
 const bad=await shared(env,'ZZZZZ');assert.equal(bad.status,400);assert.match((await bad.json()).error,/does not work/);
 assert.equal((await shared(env,'')).status,400);assert.equal((await shared(env,{x:1})).status,400);});
test('a Solo word request without a kind has no share code',async()=>{const r=await word(testEnv(),{len:5});assert.equal(r.code,undefined);});
