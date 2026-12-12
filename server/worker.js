import {blockedTags} from './social-safety.js';
import {roomPresence} from './presence.js';
import {supportRoute} from './support.js';
import {boundedBody} from './request-body.js';
import {friendsRoute,profile as friendProfile} from './friends.js';
import {activity} from './activity.js';
import {count,visit,EVENT_METRICS} from './stats.js';
import {makeRoom,ready,expire,guess,leave,rematch,view,changeSettings,settings,normalizeRace,chooseWord,giveUp,emote} from '../public/game.js';
import en from '../public/words-en.json' with {type:'json'};
import pt from '../public/words-pt.json' with {type:'json'};
import assets from './assets.js';
import onlineAnswers from './answers-en.js';
import {recentDaily,pickWord} from './room-words.js';
import solo4 from './answers-en-4.js';
import solo6 from './answers-en-6.js';
import solo7 from './answers-en-7.js';
import {encodeShare,decodeShare,wordCount} from './solo-share.js';
import {authRoute,getSession} from './auth.js';
import {protect,maintain} from './protection.js';
import {matchmaking} from './matchmaking.js';
import {settleMatch,matchProgress,leaderboardRoute} from './ranking.js';
import {dailyRoute} from './daily.js';
import {speedRoute} from './speed.js';
import {pushRoute,notifyUser,sendReminders} from './push.js';
import {isTurns,snapshotTurns,afterTurnsChange,startTurnsGame,listTurns} from './turns.js';
const dictionaries={en,pt};const allowed={en:new Set(en.allowed),pt:new Set(pt.allowed)};
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json','cache-control':'no-store','x-content-type-options':'nosniff','x-robots-tag':'noindex, nofollow'}});
// Online games draw from the larger server-only pool; friend rooms keep the published list.
function onlineAnswer(lang,exclude=[]){return pickWord(lang==='en'?onlineAnswers:dictionaries[lang].answers,exclude);}
function answer(lang,previous,exclude=[]){return pickWord(dictionaries[lang].answers,[previous,...exclude]);}
async function hash(s){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))).map(x=>x.toString(16).padStart(2,'0')).join('');}
function db(env,quiet=false){if(!env.DB)throw Error('storage_unavailable');const d=env.DB.withSession?env.DB.withSession('first-primary'):env.DB;
// Owner and test devices (cookie lexivanto_stats=off, set by visiting /?stats=off) are left out of every counter.
return quiet?{prepare:(...a)=>d.prepare(...a),batch:(...a)=>d.batch(...a),noStats:true}:d;}
export default {async scheduled(event,env,ctx){const job=sendReminders(db(env)).catch(e=>console.error('Reminders failed',String(e)));if(ctx?.waitUntil)ctx.waitUntil(job);else await job;},
async fetch(request,env,ctx){try{const url=new URL(request.url);const quiet=/(?:^|;\s*)lexivanto_stats=off(?:;|$)/.test(request.headers.get('cookie')||'');if(!url.pathname.startsWith('/api/')){
 if(url.pathname==='/.well-known/assetlinks.json'){if(!env.ANDROID_PACKAGE||!env.ANDROID_SHA256)return new Response('Not found',{status:404});return Response.json([{relation:['delegate_permission/common.handle_all_urls'],target:{namespace:'android_app',package_name:env.ANDROID_PACKAGE,sha256_cert_fingerprints:String(env.ANDROID_SHA256).split(',').map(x=>x.trim())}}],{headers:{'cache-control':'public, max-age=3600'}});}
 if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405});
 const path=url.pathname==='/'?'/index.html':url.pathname,asset=assets[path];if(!asset)return new Response('Not found',{status:404});
 const headers={'content-type':asset.type,'cache-control':url.searchParams.get('v')===asset.version&&!asset.type.startsWith('text/html')?'public, max-age=31536000, immutable':'no-cache',etag:asset.etag,'x-content-type-options':'nosniff','referrer-policy':'strict-origin-when-cross-origin','x-robots-tag':url.searchParams.has('room')?'noindex, nofollow':asset.type.startsWith('text/html')?'index, follow':asset.type.startsWith('image/')?'all':'noindex','content-security-policy':"default-src 'self'; style-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/style; script-src 'self' https://accounts.google.com/gsi/client; connect-src 'self' https://accounts.google.com; frame-src https://accounts.google.com; font-src 'self' data:; img-src 'self' data:; base-uri 'self'; form-action 'self'; frame-ancestors 'self' https://chatgpt.com https://*.chatgpt.com https://itch.io https://*.itch.io https://*.itch.zone"};
 // Shared links get their own chat preview, so an invitation reads as one.
 const q=url.searchParams,preview=path!=='/index.html'?null:q.has('room')?['Join my game on Lexivanto','I’m waiting for you. Tap to join. Free, no download, no account needed.']:q.has('friend')?['Add me on Lexivanto','Word games for two: Duel, Race and Co-op. Free, in your browser.']:q.has('solo')?['Can you solve my Lexivanto puzzle?','Same word, same rules. Free, no download, no account needed.']:null;
 if(preview){headers.etag=asset.etag.replace(/"$/,'-'+(q.has('room')?'r':q.has('friend')?'f':'s')+'"');const page=asset.body.replace(/(<meta property="og:title" content=")[^"]*/,'$1'+preview[0]).replace(/(<meta property="og:description" content=")[^"]*/,'$1'+preview[1]).replace(/(<meta property="og:url" content=")[^"]*/,'$1https://lexivanto.com/'+(q.has('room')?'?room='+encodeURIComponent(q.get('room')):q.has('friend')?'?friend='+encodeURIComponent(q.get('friend')):'?solo='+encodeURIComponent(q.get('solo'))));if(request.headers.get('if-none-match')===headers.etag)return new Response(null,{status:304,headers});return new Response(request.method==='HEAD'?null:page,{headers});}
 if(request.headers.get('if-none-match')===asset.etag)return new Response(null,{status:304,headers});
 const body=request.method==='HEAD'?null:asset.binary?Uint8Array.from(atob(asset.body),c=>c.charCodeAt(0)):asset.body;
 return new Response(body,{headers});
}
if(!['GET','POST'].includes(request.method))return json({error:'method'},405);
if(request.method==='POST'&&request.headers.get('origin')&&request.headers.get('origin')!==url.origin)return json({error:'origin'},403);
const authorization=request.headers.get('authorization')||'';
if(authorization.length>128)return json({error:'session'},401);
const accountRoute=url.pathname==='/api/friends'||url.pathname.startsWith('/api/friends/')||url.pathname.startsWith('/api/auth/')||url.pathname==='/api/push/pending';
if(!accountRoute&&!/^Bearer [a-f0-9]{64}$/.test(authorization))return json({error:'session'},401);
if(request.method==='POST'){try{const raw=await boundedBody(request,url.pathname.startsWith('/api/auth/')?14000:url.pathname==='/api/support'?8192:2048);request=new Request(request,{body:raw});}catch(e){return json({error:e.status?e.message:'invalid_request'},e.status||400);}}
const storageForProtection=db(env,quiet);
if(!await protect(request,storageForProtection))return new Response(JSON.stringify({error:'rate_limited'}),{status:429,headers:{'content-type':'application/json','cache-control':'no-store','retry-after':'60','x-robots-tag':'noindex, nofollow'}});
try{await maintain(storageForProtection);}catch(e){console.error('Cleanup failed',String(e));}
if(url.pathname==='/api/support')return await supportRoute(request,db(env,quiet));
if(url.pathname==='/api/push/pending')return await pushRoute(request,db(env,quiet),'',null,url);
if(url.pathname==='/api/friends'||url.pathname.startsWith('/api/friends/')){const storage=db(env,quiet);return await friendsRoute(request,storage,(userId,message)=>{const job=notifyUser(storage,userId,'invite',message).catch(e=>console.error('Invite push failed',String(e)));if(ctx?.waitUntil)ctx.waitUntil(job);else return job;});}
if(url.pathname.startsWith('/api/auth/'))return await authRoute(request,env,db(env,quiet));
const token=(request.headers.get('authorization')||'').replace(/^Bearer /,'');if(!/^[a-f0-9]{64}$/.test(token))return json({error:'session'},401);const auth=await hash(token);const storage=db(env,quiet);
if(url.pathname==='/api/activity'){if(request.method!=='GET')return json({error:'method'},405);return json(await activity(storage));}
if(url.pathname==='/api/leaderboard'){const account=await getSession(request,storage);return await leaderboardRoute(request,storage,account);}
// Device key for the daily word and reminders: a random id the browser keeps across tabs and restarts.
const device=request.headers.get('x-lexivanto-device')||'',deviceKey=/^[a-f0-9]{64}$/.test(device)?'g:'+await hash('device:'+device):null;
if(url.pathname.startsWith('/api/push/')){const account=await getSession(request,storage);return await pushRoute(request,storage,auth,account,url,deviceKey);}
if(url.pathname==='/api/daily'||url.pathname.startsWith('/api/daily/')){const account=await getSession(request,storage);return await dailyRoute(request,storage,auth,account,url,deviceKey);}
if(url.pathname.startsWith('/api/speed/')){const account=await getSession(request,storage);return await speedRoute(request,storage,account,url);}
let body={};if(request.method==='POST'){const raw=await request.text();if(raw.length>2048)return json({error:'too_large'},413);try{body=JSON.parse(raw);}catch{return json({error:'invalid_request'},400);}}
if(!body||typeof body!=='object'||Array.isArray(body))return json({error:'invalid_request'},400);
  if(url.pathname==='/api/event'){if(request.method!=='POST')return json({error:'method'},405);if(body.event==='visit')await visit(storage,deviceKey||auth);else if(EVENT_METRICS.includes(body.event))await count(storage,body.event);else return json({error:'invalid_request'},400);return json({ok:true});}
// Solo: a secret word of 4–7 letters, never a current Daily word and not one the player just had.
if(url.pathname==='/api/solo/word'){if(request.method!=='POST')return json({error:'method'},405);const len=[4,5,6,7].includes(body.len)?body.len:5,pool={4:solo4,5:dictionaries.en.answers,6:solo6,7:solo7}[len],avoid=Array.isArray(body.avoid)?body.avoid.filter(w=>typeof w==='string').slice(0,40):[];const skip=[...await recentDaily(storage),...avoid],count=Math.min(12,Math.max(1,Number(body.count)||1)),words=[];while(words.length<count)words.push(pickWord(pool,[...skip,...words]));const kind=['regular','custom','speed','chain'].includes(body.kind)?body.kind:null,code=kind&&words.length===wordCount(kind)?encodeShare(kind,{...(body.setup&&typeof body.setup==='object'?body.setup:{}),len},words.map(w=>pool.indexOf(w))):null;return json({len,word:words[0],words,...(code?{code}:{})});}
if(url.pathname==='/api/solo/shared'){if(request.method!=='POST')return json({error:'method'},405);const shared=decodeShare(body.code);const pool=shared&&{4:solo4,5:dictionaries.en.answers,6:solo6,7:solo7}[shared.setup.len];const words=pool&&shared.indexes.map(i=>pool[i]);if(!words||words.some(w=>!w))return json({error:'That code does not work. Check it and try again.'},400);return json({kind:shared.kind,setup:shared.setup,words,code:encodeShare(shared.kind,shared.setup,shared.indexes)});}
if(url.pathname==='/api/turns'){if(request.method!=='GET')return json({error:'method'},405);return await listTurns(storage,await getSession(request,storage));}
if(url.pathname==='/api/turns/start'){if(request.method!=='POST')return json({error:'method'},405);return await startTurnsGame(storage,await getSession(request,storage),body,await (async()=>{const daily=await recentDaily(storage);return lang=>answer(lang,null,daily);})());}
let verifiedTag=null,verifiedProfile=null;
if(request.method==='POST'&&(url.pathname==='/api/rooms'||url.pathname.endsWith('/join')||url.pathname==='/api/matchmaking/search')){const account=await getSession(request,storage);if(account){body.name=account.display_name;verifiedProfile=await friendProfile(storage,account.user_id);verifiedTag=verifiedProfile?.tag||null;}const claimed=await storage.prepare('SELECT user_id FROM friend_profiles WHERE username=?').bind(String(body.name||'').trim().toLowerCase().replace(/^@/,'')).first();if(claimed&&claimed.user_id!==account?.user_id)return json({error:'username_reserved'},409);}
if(url.pathname.startsWith('/api/matchmaking/')){if(request.method!=='POST')return json({error:'method'},405);return await matchmaking(storage,auth,body,url.pathname.split('/').at(-1),await (async()=>{const daily=await recentDaily(storage);return (lang,ex=[])=>onlineAnswer(lang,[...[].concat(ex),...daily]);})(),verifiedTag,verifiedProfile);}
const now=Date.now();const name=String(body.name||'Player').trim().slice(0,24)||'Player';
if(url.pathname==='/api/rooms'&&request.method==='POST'){await storage.prepare('DELETE FROM rooms WHERE code IN (SELECT code FROM rooms WHERE expires < ? LIMIT 100)').bind(now).run();const config=body.settings||{};const g=makeRoom(config,name,auth,answer(config.lang==='pt'?'pt':'en',null,await recentDaily(storage)),now);g.players[0].tag=verifiedTag;g.players[0].avatar=verifiedProfile?.avatar||null;g.players[0].colour=verifiedProfile?.colour||null;for(let n=0;n<4;n++){const code=Array.from(crypto.getRandomValues(new Uint8Array(6))).map(x=>x.toString(16).padStart(2,'0')).join('').toUpperCase();try{await storage.prepare('INSERT INTO rooms (code,data,revision,expires) VALUES (?,?,0,?)').bind(code,JSON.stringify(g),g.expires).run();await count(storage,'friend_rooms_created');return json({code,revision:0,...view(g,0,now)});}catch(e){if(!String(e).includes('UNIQUE'))throw e;}}return json({error:'busy'},503);}
const match=url.pathname.match(/^\/api\/rooms\/([A-F0-9]{12})(?:\/(join|ready|guess|leave|rematch|settings|choose-word|give-up|emote|info))?$/);if(!match)return json({error:'not_found'},404);const [,code,action]=match;if((action&&action!=='info'&&request.method!=='POST')||((!action||action==='info')&&request.method!=='GET'))return json({error:'method'},405);
for(let attempt=0;attempt<6;attempt++){const row=await storage.prepare('SELECT data,revision,expires FROM rooms WHERE code=?').bind(code).first();const now=Date.now();if(!row||row.expires<=now)return json({error:'room_expired'},404);const g=JSON.parse(row.data);const normalized=normalizeRace(g);if(action==='info'){if(g.online)return json({error:'not_found'},404);return json({settings:g.settings,available:g.status==='waiting'&&(!g.players[1]||g.players.some(x=>x?.auth===auth))});}let p=g.players.findIndex(x=>x?.auth===auth);let changed=normalized;const turns=isTurns(g),turnsBefore=turns?snapshotTurns(g):null;if(turns&&p<0){const account=await getSession(request,storage);if(account)p=g.players.findIndex(x=>x?.userId&&x.userId===account.user_id);}
if(action==='join'&&p<0){if(turns)return json({error:'room_full'},409);if(g.online||g.status!=='waiting'||g.players[1])return json({error:'room_full'},409);if(await blockedTags(storage,verifiedTag,g.players[0]?.tag))return json({error:'room_access'},403);g.players[1]={name,auth,tag:verifiedTag,avatar:verifiedProfile?.avatar||null,colour:verifiedProfile?.colour||null,joinedAt:now,ready:false};p=1;changed=true;}if(p<0)return json({error:'room_access'},403);
if(['ready','guess','leave','rematch','settings','choose-word','give-up','emote'].includes(action)&&body.match!==g.match)return json({error:'stale_match',room:{code,revision:row.revision,...view(g,p,now)}},409);
changed=expire(g,now)||changed;
if(g.online&&g.status==='playing'&&!action)await storage.prepare("UPDATE match_queue SET seen_at=? WHERE auth=? AND room_code=? AND status='matched' AND seen_at<?").bind(now,auth,code,now-15000).run();
try{if(action==='emote'){emote(g,p,body.emote,now);changed=true;}else if(action==='choose-word'){chooseWord(g,p,body.word,allowed[g.settings.lang],now);changed=true;}else if(action==='give-up'){giveUp(g,p);changed=true;}else if(action==='settings'){changeSettings(g,p,body.settings||{},answer(g.settings.lang,g.answer,await recentDaily(storage)));changed=true;}else if(action==='ready'){ready(g,p,now);changed=true;}else if(action==='guess'){if(g.status==='playing'){guess(g,p,body.word,allowed[g.settings.lang],now);changed=true;}else if(!changed)return json({error:'not_playing'},409);}else if(action==='leave'){leave(g,p);changed=true;}else if(action==='rematch'){{const daily=await recentDaily(storage);rematch(g,p,g.online?onlineAnswer(g.settings.lang,[g.answer,...daily]):answer(g.settings.lang,g.answer,daily));}if(g.status==='waiting'&&g.players.every(x=>x?.ready))ready(g,p,now);changed=true;}}catch(e){return json({error:e.message},400);}
const connections=await roomPresence(storage,g,code,auth,now);
if(!changed){if(g.status==='finished')await settleMatch(storage,g,code);const progress=g.status==='finished'?await matchProgress(storage,g,code,p):null;return json({code,revision:row.revision,...view(g,p,now),connections,...(progress?{progress}:{})});}const result=action==='join'?await storage.prepare("UPDATE rooms SET data=?,revision=revision+1 WHERE code=? AND revision=? AND NOT EXISTS(SELECT 1 FROM player_blocks bl JOIN friend_profiles a ON a.user_id=bl.owner JOIN friend_profiles b ON b.user_id=bl.blocked WHERE (a.tag=? AND b.tag=?) OR (b.tag=? AND a.tag=?))").bind(JSON.stringify(g),code,row.revision,verifiedTag,g.players[0]?.tag||null,verifiedTag,g.players[0]?.tag||null).run():await storage.prepare('UPDATE rooms SET data=?, revision=revision+1 WHERE code=? AND revision=?').bind(JSON.stringify(g),code,row.revision).run();if(result.meta.changes===1){if(turns)await afterTurnsChange(storage,g,code,turnsBefore,p).catch(e=>console.error('Turn update failed',String(e)));if(g.status==='finished')await settleMatch(storage,g,code);const progress=g.status==='finished'?await matchProgress(storage,g,code,p):null;return json({code,revision:row.revision+1,...view(g,p,now),connections,...(progress?{progress}:{})});}
}return json({error:'busy'},409);
}catch(e){console.error('Room request failed:',String(e));return json({error:'storage_unavailable'},503);}}};
