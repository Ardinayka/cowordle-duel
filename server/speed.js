import {score,normalize} from '../public/engine.js';
import pool from './answers-en.js';
import en from '../public/words-en.json' with {type:'json'};
import {recentDaily,pickWord} from './room-words.js';
import {leagueDay,weekStart,rankBy,WEEK_MIN_PLAYERS} from './daily.js';

// Speed run for signed-in players (December 2026). The words stay on the server, every guess is checked here and
// the three-minute clock is the server's, so a score cannot be edited or the answer read on the device.
// This does not stop a player using a word solver; guesses faster than a person can type are refused, and the
// scores are only shown among friends.
const json=(data,status=200)=>Response.json(data,{status,headers:{'cache-control':'no-store','x-content-type-options':'nosniff','x-robots-tag':'noindex, nofollow'}});
export const SPEED_MS=180000,SPEED_GRACE_MS=2000,SPEED_MIN_GAP_MS=600,SPEED_TRIES=6,SPEED_BATCH=40,SPEED_KEEP_MS=14*864e5;
const allowed=new Set(en.allowed);
const addDays=(day,n)=>new Date(Date.parse(day+'T00:00:00Z')+n*864e5).toISOString().slice(0,10);
export const speedWeek=(now=Date.now())=>weekStart(leagueDay(now));
// A run counts once its clock has started and it is over: finished, or out of time.
const COUNTED='started IS NOT NULL AND (finished=1 OR ends<?)';

function view(row,now){
 const words=JSON.parse(row.words),guesses=JSON.parse(row.guesses),answer=words[row.idx],over=!!row.finished||(row.started!=null&&now>=row.ends);
 return {id:row.id,status:over?'finished':'playing',solved:row.solved,max:SPEED_TRIES,duration:SPEED_MS,started:row.started!=null,left:row.started==null?SPEED_MS:Math.max(0,row.ends-now),
  rows:guesses.map(w=>({word:w,colors:score(w,answer)})),...(over?{answer}:{})};
}
async function friendsSpeedWeek(storage,userId,now){
 const week=speedWeek(now),friends="SELECT CASE WHEN a=? THEN b ELSE a END FROM friendships WHERE status='accepted' AND (a=? OR b=?)";
 const people=(await storage.prepare("SELECT u.id,COALESCE(f.username,u.display_name,'Friend') AS name FROM auth_profiles u LEFT JOIN friend_profiles f ON f.user_id=u.id WHERE u.id=? OR u.id IN ("+friends+")").bind(userId,userId,userId,userId).all()).results||[];
 const rows=(await storage.prepare('SELECT player,MAX(solved) AS best,COUNT(*) AS runs FROM speed_runs WHERE week=? AND '+COUNTED+' AND (player=? OR player IN ('+friends+')) GROUP BY player').bind(week,now,userId,userId,userId,userId).all()).results||[];
 const table=rows.map(r=>({name:people.find(p=>p.id===r.player)?.name||'Friend',you:r.player===userId,best:r.best,runs:r.runs}));
 const standings=rankBy(table,x=>x.best),mine=standings.find(x=>x.you);
 return {start:week,end:addDays(week,6),shown:standings.length>=WEEK_MIN_PLAYERS,standings,me:{best:mine?.best??null,runs:mine?.runs||0,position:mine?.position||null,tied:!!mine?.tied,ranked:standings.length}};
}

export async function speedRoute(request,storage,account,url,now=Date.now()){
 const userId=account?.user_id||null;
 if(url.pathname==='/api/speed/week'){
  if(request.method!=='GET')return json({error:'method'},405);
  if(!userId)return json({signedIn:false});
  return json({signedIn:true,...await friendsSpeedWeek(storage,userId,now)});
 }
 if(!userId)return json({error:'sign_in'},401);
 if(url.pathname==='/api/speed/run'){
  if(request.method!=='GET')return json({error:'method'},405);
  const id=url.searchParams.get('id');
  const row=id?await storage.prepare('SELECT * FROM speed_runs WHERE id=? AND player=?').bind(id,userId).first():await storage.prepare('SELECT * FROM speed_runs WHERE player=? AND finished=0 ORDER BY created DESC LIMIT 1').bind(userId).first();
  if(!row)return json({run:null});
  if(!row.finished&&row.started!=null&&now>=row.ends)await storage.prepare('UPDATE speed_runs SET finished=1,updated=? WHERE id=? AND finished=0').bind(now,row.id).run();
  return json({run:view(row,now)});
 }
 if(request.method!=='POST')return json({error:'method'},405);
 let body;try{const raw=await request.text();if(raw.length>512)return json({error:'too_large'},413);body=JSON.parse(raw);}catch{return json({error:'invalid_request'},400);}
 if(!body||typeof body!=='object'||Array.isArray(body))return json({error:'invalid_request'},400);
 if(url.pathname==='/api/speed/start'){
  // One run at a time: an earlier run that had started counts with what it had; one that never started is dropped.
  await storage.batch([
   storage.prepare('UPDATE speed_runs SET finished=1,updated=? WHERE player=? AND finished=0 AND started IS NOT NULL').bind(now,userId),
   storage.prepare('DELETE FROM speed_runs WHERE player=? AND finished=0').bind(userId),
   storage.prepare('DELETE FROM speed_runs WHERE rowid IN (SELECT rowid FROM speed_runs WHERE created<? LIMIT 200)').bind(now-SPEED_KEEP_MS)]);
  const skip=await recentDaily(storage,now),words=[];while(words.length<SPEED_BATCH)words.push(pickWord(pool,[...skip,...words]));
  const row={id:crypto.randomUUID(),player:userId,week:speedWeek(now),words:JSON.stringify(words),idx:0,guesses:'[]',solved:0,started:null,ends:null,finished:0};
  await storage.prepare('INSERT INTO speed_runs (id,player,week,words,idx,guesses,solved,finished,created,updated) VALUES (?,?,?,?,0,?,0,0,?,?)').bind(row.id,userId,row.week,row.words,row.guesses,now,now).run();
  return json({run:view(row,now)});
 }
 if(url.pathname==='/api/speed/guess'){
  const word=normalize(String(body.word||''));if(typeof body.id!=='string')return json({error:'invalid_request'},400);
  if(!/^[a-z]{5}$/.test(word))return json({error:'five_letters'},400);if(!allowed.has(word))return json({error:'unknown_word'},400);
  for(let attempt=0;attempt<4;attempt++){
   const row=await storage.prepare('SELECT * FROM speed_runs WHERE id=? AND player=?').bind(body.id,userId).first();
   if(!row)return json({error:'no_run'},404);
   if(row.finished||(row.started!=null&&now>row.ends+SPEED_GRACE_MS)){
    if(!row.finished)await storage.prepare('UPDATE speed_runs SET finished=1,updated=? WHERE id=? AND finished=0').bind(now,row.id).run();
    return json({error:'time_up',run:view({...row,finished:1},now)},409);
   }
   if(row.last_guess!=null&&now-row.last_guess<SPEED_MIN_GAP_MS)return json({error:'too_fast'},429);
   const words=JSON.parse(row.words),guesses=JSON.parse(row.guesses),answer=words[row.idx];
   if(guesses.includes(word))return json({error:'repeated'},400);
   guesses.push(word);
   const hit=word===answer,over=hit||guesses.length>=SPEED_TRIES,started=row.started??now,ends=row.ends??now+SPEED_MS;
   const shown=over?{rows:guesses.map(w=>({word:w,colors:score(w,answer)})),...(hit?{}:{answer})}:null;
   if(over&&row.idx+1>=words.length){const skip=await recentDaily(storage,now);for(let n=0;n<SPEED_BATCH;n++)words.push(pickWord(pool,[...skip,...words]));}
   // A guess inside the grace window is scored, then the run closes.
   const next={...row,words:JSON.stringify(words),idx:row.idx+(over?1:0),guesses:JSON.stringify(over?[]:guesses),solved:row.solved+(hit?1:0),started,ends,last_guess:now,finished:now>=ends?1:0};
   const saved=await storage.prepare('UPDATE speed_runs SET words=?,idx=?,guesses=?,solved=?,started=?,ends=?,last_guess=?,finished=?,updated=? WHERE id=? AND updated=? AND finished=0').bind(next.words,next.idx,next.guesses,next.solved,started,ends,now,next.finished,Math.max(now,row.updated+1),row.id,row.updated).run();
   if(saved.meta.changes!==1)continue;
   return json({run:view(next,now),over:over?(hit?'solved':'missed'):null,...(shown?{shown}:{})});
  }
  return json({error:'busy'},409);
 }
 return json({error:'not_found'},404);
}
