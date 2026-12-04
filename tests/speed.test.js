import {test} from 'node:test';import assert from 'node:assert/strict';import {testEnv} from './d1.js';
import {speedRoute,speedWeek,SPEED_MS,SPEED_GRACE_MS,SPEED_MIN_GAP_MS,SPEED_BATCH} from '../server/speed.js';
import en from '../public/words-en.json' with {type:'json'};

const T0=Date.parse('2026-12-02T10:00:00Z');// a Wednesday
const call=async(e,{user='u1',path,body,now=T0,query=''})=>{const url=new URL('https://game.test/api/speed'+path+query);const r=await speedRoute(new Request(url,body?{method:'POST',body:JSON.stringify(body)}:{}),e.DB,user?{user_id:user}:null,url,now);return {...await r.json(),http:r.status};};
const people=e=>{for(const [id,name] of [['u1','maya'],['u2','rui'],['u3','stranger']]){e.sql.prepare('INSERT INTO auth_profiles VALUES (?,?,?,?)').run(id,id,name,T0);e.sql.prepare('INSERT INTO friend_profiles (user_id,username,tag) VALUES (?,?,?)').run(id,name,'LEX-'+id);}e.sql.prepare("INSERT INTO friendships VALUES ('f','u1','u2','u1','accepted',?)").run(T0);};
const secret=(e,id)=>{const r=e.sql.prepare('SELECT words,idx FROM speed_runs WHERE id=?').get(id);return JSON.parse(r.words)[r.idx];};
const wrongFor=(answer,n=6)=>en.allowed.filter(w=>w!==answer).slice(100,100+n);
// Plays whole words quickly: each guess arrives one second after the last.
async function solve(e,id,clock,user='u1'){clock.t+=1000;return call(e,{user,path:'/guess',body:{id,word:secret(e,id)},now:clock.t});}

test('speed run: sign-in required, the answer never leaves the server while a word is in play',async t=>{
 const e=testEnv();t.after(()=>e.sql.close());people(e);
 for(const [path,body] of [['/start',{}],['/guess',{id:'x',word:'crane'}],['/run',null]])assert.equal((await call(e,{user:null,path,body})).http,401,path);
 assert.deepEqual(await call(e,{user:null,path:'/week'}),{signedIn:false,http:200});
 const start=await call(e,{path:'/start',body:{}});assert.equal(start.http,200);assert.equal(start.run.status,'playing');assert.equal(start.run.started,false);assert.equal(start.run.left,SPEED_MS);assert.equal(start.run.answer,undefined);assert.equal(JSON.stringify(start).includes('words'),false);
 const id=start.run.id,answer=secret(e,id),wrong=wrongFor(answer);
 const g1=await call(e,{path:'/guess',body:{id,word:wrong[0]},now:T0+5000});
 assert.equal(g1.http,200);assert.equal(g1.run.rows.length,1);assert.equal(g1.run.rows[0].colors.length,5);assert.equal(g1.over,null);assert.equal(g1.run.answer,undefined);assert.equal(JSON.stringify(g1).includes('"'+answer+'"'),false);
 assert.equal(g1.run.started,true,'the clock starts with the first guess');assert.equal(g1.run.left,SPEED_MS);
 assert.equal((await call(e,{path:'/guess',body:{id,word:wrong[0]},now:T0+7000})).error,'repeated');
 assert.equal((await call(e,{path:'/guess',body:{id,word:'qwert'},now:T0+7000})).error,'unknown_word');
 assert.equal((await call(e,{path:'/guess',body:{id,word:'abc'},now:T0+7000})).error,'five_letters');
 assert.equal((await call(e,{user:'u2',path:'/guess',body:{id,word:wrong[1]},now:T0+7000})).http,404,'another player cannot touch the run');
 assert.equal((await call(e,{user:'u2',path:'/run',query:'?id='+id})).run,null);
});

test('speed run: solved and missed words, guesses faster than a person are refused',async t=>{
 const e=testEnv();t.after(()=>e.sql.close());people(e);
 const id=(await call(e,{path:'/start',body:{}})).run.id,first=secret(e,id),wrong=wrongFor(first);
 await call(e,{path:'/guess',body:{id,word:wrong[0]},now:T0});
 const fast=await call(e,{path:'/guess',body:{id,word:first},now:T0+SPEED_MIN_GAP_MS-1});assert.equal(fast.http,429);assert.equal(fast.error,'too_fast');
 const hit=await call(e,{path:'/guess',body:{id,word:first},now:T0+SPEED_MIN_GAP_MS});
 assert.equal(hit.over,'solved');assert.equal(hit.run.solved,1);assert.deepEqual(hit.run.rows,[],'the next word starts empty');assert.equal(hit.shown.rows.length,2);assert.equal(hit.shown.answer,undefined);assert.deepEqual(hit.shown.rows[1].colors,Array(5).fill('exact'));
 const second=secret(e,id);assert.notEqual(second,first);
 let last,at=T0+SPEED_MIN_GAP_MS;for(const w of wrongFor(second)){at+=1000;last=await call(e,{path:'/guess',body:{id,word:w},now:at});}
 assert.equal(last.over,'missed');assert.equal(last.shown.answer,second,'a missed word is shown once it is over');assert.equal(last.run.solved,1);assert.deepEqual(last.run.rows,[]);
 const resume=await call(e,{path:'/run',now:at+500});assert.equal(resume.run.id,id);assert.equal(resume.run.solved,1);assert.equal(resume.run.left,SPEED_MS-(at+500-T0));assert.equal(resume.run.answer,undefined);
});

test('speed run: the server clock ends the run; a late guess is refused',async t=>{
 const e=testEnv();t.after(()=>e.sql.close());people(e);
 const id=(await call(e,{path:'/start',body:{}})).run.id,clock={t:T0};
 assert.equal((await solve(e,id,clock)).run.solved,1);const began=clock.t;
 const buzzer=await call(e,{path:'/guess',body:{id,word:secret(e,id)},now:began+SPEED_MS+SPEED_GRACE_MS});
 assert.equal(buzzer.http,200,'a guess inside the grace window is scored');assert.equal(buzzer.run.solved,2);assert.equal(buzzer.run.status,'finished');assert.equal(typeof buzzer.run.answer,'string');
 const late=await call(e,{path:'/guess',body:{id,word:'crane'},now:began+SPEED_MS+SPEED_GRACE_MS+5000});assert.equal(late.http,409);assert.equal(late.error,'time_up');assert.equal(late.run.solved,2);
 // Without a last guess, the run closes when it is next read.
 const id2=(await call(e,{path:'/start',body:{},now:T0+4e5})).run.id,c2={t:T0+4e5};await solve(e,id2,c2);
 assert.equal((await call(e,{path:'/run',query:'?id='+id2,now:c2.t+1000})).run.status,'playing');
 const over=await call(e,{path:'/run',query:'?id='+id2,now:c2.t+SPEED_MS});assert.equal(over.run.status,'finished');assert.equal(over.run.solved,1);assert.equal(over.run.left,0);
 assert.equal((await call(e,{path:'/guess',body:{id:id2,word:'crane'},now:c2.t+SPEED_MS+100})).error,'time_up');
 assert.equal((await call(e,{path:'/run',now:c2.t+SPEED_MS+200})).run,null,'no run left to resume');
 // A guess that arrives after the grace window, with nothing having closed the run first, is refused and not scored.
 const id3=(await call(e,{path:'/start',body:{},now:T0+9e5})).run.id,c3={t:T0+9e5};await solve(e,id3,c3);
 const tooLate=await call(e,{path:'/guess',body:{id:id3,word:secret(e,id3)},now:c3.t+SPEED_MS+SPEED_GRACE_MS+1});
 assert.equal(tooLate.http,409);assert.equal(tooLate.error,'time_up');assert.equal(tooLate.run.solved,1);assert.equal(tooLate.run.status,'finished');assert.equal(e.sql.prepare('SELECT finished,solved FROM speed_runs WHERE id=?').get(id3).solved,1);
});

test('speed run: one run at a time; more words are added before they run out',async t=>{
 const e=testEnv();t.after(()=>e.sql.close());people(e);
 const never=(await call(e,{path:'/start',body:{}})).run.id;
 const a=(await call(e,{path:'/start',body:{},now:T0+1000})).run.id;assert.equal(e.sql.prepare('SELECT COUNT(*) AS n FROM speed_runs WHERE id=?').get(never).n,0,'a run that never started is dropped');
 const clock={t:T0+2000};await solve(e,a,clock);
 const b=(await call(e,{path:'/start',body:{},now:clock.t+5000})).run.id;
 const old=e.sql.prepare('SELECT finished,solved FROM speed_runs WHERE id=?').get(a);assert.equal(old.finished,1);assert.equal(old.solved,1,'a started run keeps its score');
 assert.equal((await call(e,{path:'/guess',body:{id:a,word:'crane'},now:clock.t+9000})).error,'time_up');
 e.sql.prepare('UPDATE speed_runs SET idx=? WHERE id=?').run(SPEED_BATCH-1,b);const c2={t:clock.t+10000};await solve(e,b,c2);
 const words=JSON.parse(e.sql.prepare('SELECT words FROM speed_runs WHERE id=?').get(b).words);assert.equal(words.length,SPEED_BATCH*2);assert.equal(new Set(words).size,words.length,'no word repeats in a run');
 e.sql.prepare("INSERT INTO speed_runs (id,player,week,words,finished,created,updated) VALUES ('old','u3','2026-11-09','[]',1,?,?)").run(T0-20*864e5,T0-20*864e5);
 await call(e,{path:'/start',body:{},now:c2.t+1000});assert.equal(e.sql.prepare("SELECT COUNT(*) AS n FROM speed_runs WHERE id='old'").get().n,0,'runs older than two weeks are pruned');
});

test('speed run friends\' week: best run each, friends only, this week only, equal scores share a place',async t=>{
 const e=testEnv();t.after(()=>e.sql.close());people(e);
 assert.equal(speedWeek(T0),'2026-11-30');
 const play=async(user,n,at)=>{const id=(await call(e,{user,path:'/start',body:{},now:at})).run.id,clock={t:at};for(let i=0;i<n;i++)await solve(e,id,clock,user);if(!n){clock.t+=1000;await call(e,{user,path:'/guess',body:{id,word:wrongFor(secret(e,id))[0]},now:clock.t});}return {id,ends:clock.t+SPEED_MS};};
 const mine=await play('u1',2,T0);
 const alone=await call(e,{path:'/week',now:T0+60000});assert.equal(alone.signedIn,true);assert.deepEqual(alone.standings,[],'a run still on the clock does not count yet');assert.equal(alone.shown,false);
 const after=T0+10*60000;
 const one=await call(e,{path:'/week',now:after});assert.equal(one.standings.length,1);assert.equal(one.shown,false,'standings need two players');assert.equal(one.me.best,2);
 await play('u1',1,after);await play('u2',3,after);await play('u3',9,after);
 e.sql.prepare("INSERT INTO speed_runs (id,player,week,words,solved,started,ends,finished,created,updated) VALUES ('lastweek','u2','2026-11-23','[]',30,1,2,1,?,?)").run(T0-5*864e5,T0-5*864e5);
 const week=await call(e,{path:'/week',now:after+10*60000});
 assert.equal(week.shown,true);assert.deepEqual(week.standings.map(x=>[x.name,x.best,x.runs,x.position,x.you]),[['rui',3,1,1,false],['maya',2,2,2,true]]);assert.deepEqual([week.start,week.end],['2026-11-30','2026-12-06']);assert.equal(week.me.position,2);assert.equal(week.me.ranked,2);
 await play('u1',3,after+20*60000);const tie=await call(e,{path:'/week',now:after+40*60000});assert.deepEqual(tie.standings.map(x=>[x.position,x.tied]),[[1,true],[1,true]]);
 assert.equal((await call(e,{user:'u3',path:'/week',now:after+40*60000})).standings.length,1,'a stranger sees only their own run');
 assert.equal((await call(e,{path:'/week',now:T0+7*864e5})).standings.length,0,'a new week starts empty');
 void mine;
});
