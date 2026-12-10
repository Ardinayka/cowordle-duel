import {test} from 'node:test';import assert from 'node:assert/strict';import {testEnv} from './d1.js';
import {makeRoom,begin,guess,expire,leave,rematch,view,rankedSettings} from '../public/game.js';
import {settleMatch,matchProgress,kFactor,ratingDelta,tierFor,nextTier,stakesFor,competitiveStatus} from '../server/ranking.js';
import {matchmaking,windowFor} from '../server/matchmaking.js';
import pool from '../server/answers-en.js';
import en from '../public/words-en.json' with {type:'json'};

const allowed=new Set(en.allowed),T0=1_000_000;
function rankedRoom(){const g=makeRoom(rankedSettings('en'),'A','a','crane',T0);g.online=true;g.queue='ranked';g.answers=['crane','sloth','pudgy'];g.players[1]={name:'B',auth:'b',ready:true};begin(g,T0);return g;}
const profile=(db,id,tag)=>db.prepare('INSERT INTO friend_profiles (user_id,username,tag,avatar,colour,seen_at,available) VALUES (?,?,?,?,?,?,?)').run(id,id,tag,'robot','#51d4ff',Date.now(),1);
const normalGames=(db,id,n)=>{for(let i=0;i<n;i++)db.prepare("INSERT INTO match_results (id,room_code,match,mode,player_a,player_b,winner,reason,rated,settled,created,queue) VALUES (?,?,?,?,?,?,?,?,0,1,?,'normal')").run(id+'n'+i,'R'+i,1,'duel',id,null,null,'solved',Date.now());};

test('Competitive Duel is best of 3 with a 45 s clock, a 20 s reply clock and a short introduction',()=>{
 const g=rankedRoom();assert.equal(g.status,'playing');assert.equal(g.settings.seconds,45);assert.equal(g.word,1);
 assert.throws(()=>guess(g,0,'crane',allowed,T0+1000),/not_started/);
 const start=T0+3000;assert.equal(g.deadline,start+45000);
 guess(g,0,'slate',allowed,start+1000);assert.equal(g.deadline,start+21000,'reply clock shortens once one player locks');
 guess(g,1,'crane',allowed,start+5000);assert.equal(g.status,'playing');assert.deepEqual(g.score,[0,1]);assert.equal(g.word,2);assert.equal(g.rows.length,0);
 const v=view(g,0,start+5000);assert.equal(v.words[0].answer,'crane');assert.equal(v.answer,null);assert.equal(JSON.stringify(v).includes('pudgy'),false,'future answers stay on the server');
 const w2=g.startsAt;assert.equal(w2,start+5000+4000);
 guess(g,0,'sloth',allowed,w2+100);guess(g,1,'slate',allowed,w2+200);assert.deepEqual(g.score,[1,1]);assert.equal(g.word,3);
 // 1–1 going into word 3, so word 3 is sudden death: own boards, first correct guess wins.
 const w3=g.startsAt;assert.equal(g.sd,true);guess(g,1,'crane',allowed,w3+100);assert.equal(g.status,'playing');guess(g,0,'pudgy',allowed,w3+900);
 assert.equal(g.status,'finished');assert.equal(g.reason,'score');assert.equal(g.winner,0);assert.deepEqual(g.score,[2,1]);assert.equal(g.words[2].sudden,true);
 assert.throws(()=>rematch(g,0,'crane'),/no_rematch/);
});

test('an idle Competitive match times out word by word, then sudden death ends with no winner when nobody guesses',()=>{
 const g=rankedRoom();assert.equal(expire(g,T0+10*60000),true);
 assert.equal(g.status,'finished');assert.equal(g.reason,'timeout');assert.equal(g.words.length,3);assert.equal(g.words[2].sudden,true);assert.deepEqual(g.score,[0,0]);assert.equal(g.winner,null);
});

// Plays one round: both lock a guess (seat 0 first).
const round=(g,a,b,t)=>{guess(g,0,a,allowed,t);guess(g,1,b,allowed,t+500);};
const misses=['slate','audio','gamer','tears','lions','drink','fjord','vexed'];
const drawWord=(g,t)=>{for(let r=0;r<4;r++)round(g,misses[2*r],misses[2*r+1],t+r*2000);};

test('a Competitive word ends after 4 rounds with no winner when nobody solves it',()=>{
 const g=rankedRoom(),s=T0+3000;for(let r=0;r<3;r++){round(g,misses[2*r],misses[2*r+1],s+r*2000);assert.equal(g.round,r+2);}
 round(g,misses[6],misses[7],s+6000);assert.equal(g.word,2);assert.deepEqual(g.score,[0,0]);assert.equal(g.words[0].winner,null);assert.equal(g.words[0].reason,'rounds');assert.equal(g.rows.length,0);
});

test('2–0 ends the match after word 2; both solving in one round goes to the earlier lock',()=>{
 const g=rankedRoom();round(g,'crane','crane',T0+3000);assert.deepEqual(g.score,[1,0]);
 round(g,'sloth','slate',g.startsAt+100);assert.equal(g.status,'finished');assert.equal(g.winner,0);assert.deepEqual(g.score,[2,0]);assert.equal(g.reason,'score');
});

test('1–0 going into word 3: a drawn word 3 gives the leader the match',()=>{
 const g=rankedRoom();drawWord(g,T0+3000);round(g,'slate','sloth',g.startsAt+100);assert.deepEqual(g.score,[0,1]);assert.equal(g.word,3);assert.equal(g.sd,false,'1–0 is not sudden death');
 drawWord(g,g.startsAt+100);assert.equal(g.status,'finished');assert.equal(g.winner,1);assert.deepEqual(g.score,[0,1]);assert.equal(g.words.length,3);
});

test('1–0 going into word 3 and the trailer wins it: word 4 is sudden death',()=>{
 const g=rankedRoom();drawWord(g,T0+3000);round(g,'slate','sloth',g.startsAt+100);
 round(g,'pudgy','slate',g.startsAt+100);assert.deepEqual(g.score,[1,1]);assert.equal(g.word,4);assert.equal(g.sd,true);assert.equal(g.status,'playing');
 const t=g.startsAt;guess(g,0,'slate',allowed,t+100);guess(g,0,'audio',allowed,t+200);assert.equal(g.boards[0].length,2);
 guess(g,1,g.answer,allowed,t+300);assert.equal(g.status,'finished');assert.equal(g.winner,1);assert.deepEqual(g.score,[1,2]);
});

test('0–0 going into word 3: sudden death hides the other board, runs a clock per player and ends after 3 missed clocks',()=>{
 const g=rankedRoom();drawWord(g,T0+3000);drawWord(g,g.startsAt+100);assert.equal(g.word,3);assert.equal(g.sd,true);
 const t=g.startsAt;assert.throws(()=>guess(g,0,'slate',allowed,t-10),/not_started/);
 guess(g,0,'slate',allowed,t+1000);assert.throws(()=>guess(g,0,'slate',allowed,t+1500),/repeated/);
 const v0=view(g,0,t+2000),v1=view(g,1,t+2000);assert.equal(v0.sd,true);assert.equal(v0.boards[0].length,1);assert.equal(v1.boards[0].length,0,'opponent letters stay hidden');assert.deepEqual(v1.counts,[1,0]);
 assert.equal(v0.deadline,t+46000);assert.equal(v1.deadline,t+45000);
 // Player 1 never guesses; player 0 keeps guessing in time. Each missed clock skips player 1's guess.
 guess(g,0,'audio',allowed,t+40000);guess(g,0,'gamer',allowed,t+80000);guess(g,0,'tears',allowed,t+120000);
 expire(g,t+135001);assert.equal(g.status,'finished');assert.equal(g.winner,0);assert.equal(g.reason,'timeout');assert.deepEqual(g.score,[1,0]);
});

test('leaving before any guess is no contest; leaving later forfeits',()=>{
 const a=rankedRoom();leave(a,0);assert.equal(a.reason,'no_contest');assert.equal(a.winner,null);assert.equal(a.leaver,0);
 const b=rankedRoom();guess(b,1,'slate',allowed,T0+4000);leave(b,0);assert.equal(b.reason,'left');assert.equal(b.winner,1);
});

test('K schedule, placement half-risk, rating floor and tiers with a 25-point buffer',()=>{
 assert.equal(kFactor(0,1000,10),48);assert.equal(kFactor(10,1000,10),32);assert.equal(kFactor(40,1000,40),24);assert.equal(kFactor(40,1450,40),16);
 assert.equal(kFactor(10,1000,2),16,'opponents of a placement player risk half');
 assert.equal(ratingDelta(1000,1000,1,0,0),24);assert.equal(ratingDelta(405,405,0,40,40),-5,'floor at 400');
 assert.equal(tierFor(899),'Bronze');assert.equal(tierFor(1000),'Gold');assert.equal(tierFor(1300),'Master');
 assert.equal(nextTier(1080,'Platinum'),'Platinum');assert.equal(nextTier(1074,'Platinum'),'Gold');assert.equal(nextTier(1210,'Gold'),'Diamond');
 const s=stakesFor({rating:1000,rated_games:20},{rating:1000,rated_games:20});assert.deepEqual([s.win,s.draw,s.lose],[16,0,-16]);
});

test('placements end with a tier, leaving earns a cooldown, and existing ratings are not recalculated',async t=>{
 const e=testEnv();t.after(()=>e.sql.close());profile(e.sql,'u1','LEX-000000000001');profile(e.sql,'u2','LEX-000000000002');
 e.sql.prepare('INSERT INTO player_ratings (user_id,rating,rated_games,wins,draws,losses,xp,updated) VALUES (?,?,?,?,?,?,?,?)').run('u2',1180,40,25,0,15,800,1);
 for(let m=1;m<=5;m++)await settleMatch(e.DB,{online:true,queue:'ranked',status:'finished',settings:{mode:'duel',bestOf:3},match:m,score:[2,0],players:[{tag:'LEX-000000000001'},{tag:'LEX-000000000002'}],winner:0,reason:'score'},'ROOM00000001');
 const p=await matchProgress(e.DB,{players:[{tag:'LEX-000000000001'}],match:5},'ROOM00000001',0);
 assert.equal(p.placement.done,true);assert.equal(p.placedNow,true);assert.ok(p.tier);
 const u2=e.sql.prepare('SELECT rating,rated_games,tier FROM player_ratings WHERE user_id=?').get('u2');assert.equal(u2.rated_games,45);
 assert.ok(u2.rating<1180&&u2.rating>1180-5*24,'established player risked half against placements');
 await settleMatch(e.DB,{online:true,queue:'ranked',status:'finished',settings:{mode:'duel',bestOf:3},match:6,players:[{tag:'LEX-000000000001'},{tag:'LEX-000000000002'}],winner:null,reason:'no_contest',leaver:1},'ROOM00000001');
 const status=await competitiveStatus(e.DB,'u2');assert.ok(status.cooldownUntil>Date.now()+4*60000);
 assert.equal(e.sql.prepare('SELECT rated FROM match_results WHERE match=6').get().rated,0);
});

test('Competitive needs sign-in and no cooldown; 3 finished Normal games unlock it',async t=>{
 const e=testEnv();t.after(()=>e.sql.close());profile(e.sql,'u1','LEX-000000000001');
 assert.equal((await competitiveStatus(e.DB,'u1')).unlocked,false,'3 Normal games unlock Competitive');normalGames(e.sql,'u1',2);assert.equal((await competitiveStatus(e.DB,'u1')).unlocked,false);
 e.sql.prepare("INSERT INTO match_results (id,room_code,match,mode,player_a,player_b,winner,reason,rated,settled,created,queue) VALUES ('x','X',1,'duel','u1',null,null,'cancelled',0,1,?,'normal')").run(Date.now());assert.equal((await competitiveStatus(e.DB,'u1')).unlocked,false,'cancelled games do not count');
 e.sql.prepare("INSERT INTO match_results (id,room_code,match,mode,player_a,player_b,winner,reason,rated,settled,created,queue) VALUES ('y','Y',1,'duel',null,'u1','u1','solved',0,1,?,'normal')").run(Date.now());assert.equal((await competitiveStatus(e.DB,'u1')).unlocked,true);
 assert.equal((await competitiveStatus(e.DB,'u1',Date.now(),5)).unlocked,false);for(const i of [7,8])e.sql.prepare("INSERT INTO match_results (id,room_code,match,mode,player_a,player_b,winner,reason,rated,settled,created,queue) VALUES (?,?,1,'duel','u1',null,null,'solved',0,1,?,'normal')").run('z'+i,'Z'+i,Date.now());assert.equal((await competitiveStatus(e.DB,'u1',Date.now(),5)).unlocked,true);
});
test('matching uses a widening rating window and starts with no ready check',async t=>{
 const e=testEnv();t.after(()=>e.sql.close());profile(e.sql,'u1','LEX-000000000001');profile(e.sql,'u2','LEX-000000000002');
 const search=(seat,tag)=>matchmaking(e.DB,seat,{searchId:seat.repeat(32),name:seat,mode:'duel',lang:'en',queue:'ranked'},'search',(lang,skip=[])=>pool.find(w=>![].concat(skip).includes(w)),tag);
 assert.equal((await search('f',null)).status,403);
  normalGames(e.sql,'u1',5);normalGames(e.sql,'u2',5);
 e.sql.prepare('INSERT INTO player_ratings (user_id,rating,rated_games,wins,draws,losses,xp,updated) VALUES (?,?,?,?,?,?,?,?)').run('u2',1250,20,10,0,10,0,1);
 assert.equal((await (await search('a','LEX-000000000001')).json()).window,100);
 assert.equal((await (await search('b','LEX-000000000002')).json()).status,'searching','250 apart: no match at first');
 e.sql.prepare('UPDATE match_queue SET created=created-31000 WHERE auth=?').run('a');
 const matched=await (await search('b','LEX-000000000002')).json();assert.equal(matched.status,'matched','window has widened to 300');
 const room=matched.room;assert.equal(room.status,'playing','no ready check');assert.equal(room.queue,'ranked');assert.equal(room.word,1);assert.ok(room.stakes.win>0&&room.stakes.lose<0);
 const g=JSON.parse(e.sql.prepare('SELECT data FROM rooms').get().data);assert.equal(new Set(g.answers).size,4);
 assert.equal(windowFor(0),100);assert.equal(windowFor(59000),400);assert.equal(windowFor(60000),null);
});

test('a fourth rated game between the same pair in a day is played but not rated',async t=>{
 const e=testEnv();t.after(()=>e.sql.close());profile(e.sql,'u1','LEX-000000000001');profile(e.sql,'u2','LEX-000000000002');normalGames(e.sql,'u1',5);normalGames(e.sql,'u2',5);
 for(let i=0;i<3;i++)e.sql.prepare("INSERT INTO match_results (id,room_code,match,mode,player_a,player_b,winner,reason,rated,settled,created,queue) VALUES (?,?,1,'duel','u2','u1','u1','score',1,1,?,'ranked')").run('p'+i,'P'+i,Date.now());
 const search=seat=>matchmaking(e.DB,seat,{searchId:seat.repeat(32),name:seat,mode:'duel',lang:'en',queue:'ranked'},'search',()=>'crane','LEX-00000000000'+(seat==='a'?1:2));
 await search('a');const room=(await (await search('b')).json()).room;assert.equal(room.unrated,'pair_cap');assert.equal(room.stakes,undefined);
});

test('Competitive prefers an opponent you have not had a rated game with today',async t=>{
 const e=testEnv();t.after(()=>e.sql.close());for(const n of [1,2,3]){profile(e.sql,'u'+n,'LEX-00000000000'+n);normalGames(e.sql,'u'+n,3);}
 e.sql.prepare("INSERT INTO match_results (id,room_code,match,mode,player_a,player_b,winner,reason,rated,settled,created,queue) VALUES ('p0','P0',1,'duel','u1','u2','u1','score',1,1,?,'ranked')").run(Date.now());
 // u2 and u3 have blocked each other, so both wait in the queue; u2 has waited longer.
 e.sql.prepare("INSERT INTO player_blocks (id,owner,blocked,created) VALUES ('b1','u2','u3',1)").run();
 const search=n=>matchmaking(e.DB,'s'+n,{searchId:String(n).repeat(32),name:'p'+n,mode:'duel',lang:'en',queue:'ranked'},'search',()=>'crane','LEX-00000000000'+n);
 await search(2);e.sql.prepare('UPDATE match_queue SET created=created-1000').run();await search(3);
 const room=(await (await search(1)).json()).room;assert.equal(room.players[1]?.tag,'LEX-000000000003');
 const seats=e.sql.prepare("SELECT auth FROM match_queue WHERE status='matched' ORDER BY auth").all().map(r=>r.auth);assert.deepEqual(seats,['s1','s3']);
});

test('a friend Duel is never rated and records no result, even between signed-in players',async t=>{
 const e=testEnv();t.after(()=>e.sql.close());profile(e.sql,'u1','LEX-000000000001');profile(e.sql,'u2','LEX-000000000002');
 const g=makeRoom(rankedSettings('en'),'A','a','crane',T0);g.players[0].tag='LEX-000000000001';g.players[1]={name:'B',auth:'b',tag:'LEX-000000000002',ready:true};
 Object.assign(g,{status:'finished',winner:0,reason:'score',match:1});
 await settleMatch(e.DB,g,'FRIEND123456');
 assert.equal(e.sql.prepare('SELECT COUNT(*) n FROM match_results').get().n,0);assert.equal(e.sql.prepare('SELECT COUNT(*) n FROM player_ratings').get().n,0);
});

test('the online answer pool is large, valid and never shipped to the browser',async()=>{
 assert.ok(pool.length>=2000);assert.equal(new Set(pool).size,pool.length);assert.ok(pool.every(w=>allowed.has(w)));
 const assets=JSON.stringify((await import('../server/assets.js')).default);
 const serverOnly=pool.filter(w=>!en.answers.includes(w));assert.ok(serverOnly.length>1000);
 assert.equal(assets.includes(JSON.stringify(serverOnly.slice(0,5)).slice(1,-1)),false);
});
