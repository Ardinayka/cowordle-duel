// Ranks screen: your rank card, the season's tier ladder, standings (friends or everyone) and this week's
// friends' tables. Data comes from /api/leaderboard, /api/daily/week and /api/speed/week; nothing here is invented.
import {badgeChip} from './friends.js';
const $=id=>document.getElementById(id);
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};
const plural=(n,word)=>n+' '+word+(n===1?'':'s');
const tierKey=name=>(name||'').toLowerCase();
// Grouping by tier helps while the board is small; one ranked list reads better once it fills up.
export const GROUP_BELOW=50;

// Progress inside the current tier. The bar starts 25 points under the floor: you keep a tier until you drop
// below that safe zone (server/ranking.js nextTier), so the shaded part is real, not decoration.
export function tierProgress(rating,tier,tiers,buffer=25){
 const i=Math.max(0,tiers.findIndex(t=>t.name===tier)),floor=tiers[i].floor,next=tiers[i+1];
 if(!next)return {top:true,floor};
 const lo=i===0?next.floor-100:floor-buffer,hi=next.floor,clamp=x=>Math.max(0,Math.min(1,x));
 return {top:false,next:next.name,toNext:Math.max(0,hi-rating),fill:clamp((rating-lo)/(hi-lo)),safe:i===0?0:clamp((floor-lo)/(hi-lo)),
  inSafe:i>0&&rating<floor,below:i>0?tiers[i-1].name:null,dropIn:i>0?rating-(floor-buffer):null};
}
export function record(x){return (x.wins||0)+'W '+(x.draws||0)+'D '+(x.losses||0)+'L';}
export function weekWindow(start,end,today){
 const fmt=d=>new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'});
 const left=Math.round((Date.parse(end)-Date.parse(today))/864e5)+1;
 const same=start.slice(0,7)===end.slice(0,7);
 return fmt(start)+'–'+(same?String(Number(end.slice(8))):fmt(end))+' · '+(left<=1?'last day':left===2?'resets tomorrow':'resets in '+left+' days');
}
// The line that gives a reason to play today: the gap to the friend just above you.
export function chaseLine(standings){
 const me=standings.find(x=>x.you);if(!me)return '';
 if(!me.position)return '';
 if(me.position===1)return standings.some(x=>!x.you&&x.position===1)?'Tied for first':'You lead';
 const above=standings.filter(x=>x.position&&x.points>me.points).sort((a,b)=>a.points-b.points)[0];
 return above?plural(above.points-me.points+1,'point')+' to pass '+above.name:'';
}
export function setupSeg(listId,onChange){
 const list=$(listId),tabs=[...list.querySelectorAll('[role=tab]')];
 const select=(tab,focus)=>{for(const t of tabs){const on=t===tab;t.setAttribute('aria-selected',on);t.tabIndex=on?0:-1;const panel=$(t.getAttribute('aria-controls'));if(panel)panel.hidden=!on;}if(focus)tab.focus();onChange?.(tab.id);};
 for(const t of tabs){t.onclick=()=>select(t);t.onkeydown=e=>{const i=tabs.indexOf(t),n=e.key==='ArrowRight'?i+1:e.key==='ArrowLeft'?i-1:e.key==='Home'?0:e.key==='End'?tabs.length-1:null;if(n===null)return;e.preventDefault();select(tabs[(n+tabs.length)%tabs.length],true);};}
 return {select:id=>select($(id)),selected:()=>tabs.find(t=>t.getAttribute('aria-selected')==='true')?.id};
}
function tierBadge(name,label){const b=el('span','tier-badge tier-'+tierKey(name),label||name);return b;}
function countdown(until,now){const s=Math.max(0,Math.ceil((until-now)/1000)),h=Math.floor(s/3600),m=Math.floor(s%3600/60),r=s%60;return h?h+'h '+String(m).padStart(2,'0')+'m':m+':'+String(r).padStart(2,'0');}

let cooldownTimer=null;
export function renderHero(box,data,{onSignIn,onPlay}){
 clearInterval(cooldownTimer);box.replaceChildren();const me=data.mine;box.className='rank-hero';
 if(!me){box.classList.add('guest');box.append(el('p','rank-kicker','Your rank'),el('p','rank-title','Get a rating'),el('p','rank-line','Sign in, play '+plural(data.unlockGames||3,'Normal game')+', then '+(data.placementGames||5)+' Competitive matches.'));const b=el('button','primary full','Sign in');b.type='button';b.onclick=onSignIn;box.append(b);return;}
 const placed=me.rated_games>=me.placement.of;
 const top=el('div','rank-top');
 if(placed){
  box.classList.add('tier-'+tierKey(me.tier));
  const p=tierProgress(me.rating,me.tier,data.tiers,data.buffer);
  top.append(tierBadge(me.tier),el('span','rank-place',me.rank?'#'+me.rank+' of '+data.ranked:''));
  const num=el('p','rank-rating');num.append(el('strong',null,String(me.rating)),el('span',null,' rating'));
  box.append(top,num);
  if(!p.top){
   const bar=el('div','tier-bar');bar.setAttribute('role','img');
   const say=p.inSafe?'Safe zone: '+plural(p.dropIn,'point')+' before '+p.below:plural(p.toNext,'point')+' to '+p.next;
   bar.setAttribute('aria-label',say);
   if(p.safe){const safe=el('span','tier-safe');safe.style.width=(p.safe*100)+'%';bar.append(safe);}
   const fill=el('span','tier-fill');fill.style.width=(p.fill*100)+'%';bar.append(fill);
   const label=el('p','rank-line'+(p.inSafe?' warn':''),say);
   box.append(bar,label);
  }else box.append(el('p','rank-line','Top tier'));
  const meta=el('p','rank-meta',record(me)+(me.peak_rating?' · Peak '+me.peak_rating:''));box.append(meta);
 }else{
  box.classList.add('placing');
  top.append(tierBadge('placement','Placements'),el('span','rank-place',me.placement.played+' of '+me.placement.of));
  const pips=el('ol','pips');pips.setAttribute('aria-label','Placement '+me.placement.played+' of '+me.placement.of);
  for(let i=0;i<me.placement.of;i++){const li=el('li',i<me.placement.played?'done':'');pips.append(li);}
  box.append(top,el('p','rank-title','Your tier is hidden'),pips);
  if(me.rated_games)box.append(el('p','rank-meta',record(me)));
 }
 if(!me.unlocked&&!me.rated_games){
  const left=Math.max(0,(me.normalNeeded||0)-(me.normalGames||0));
  box.append(el('p','rank-line','Competitive opens after '+plural(left,'more Normal game')+'.'));
  const b=el('button','full','Play Normal');b.type='button';b.onclick=()=>onPlay('normal');box.append(b);return;
 }
 const play=el('button','primary full','Play Competitive');play.type='button';play.onclick=()=>onPlay('competitive');
 if(me.cooldownUntil&&me.cooldownUntil>Date.now()){
  const line=el('p','rank-line warn');const tick=()=>{const now=Date.now();if(now>=me.cooldownUntil){clearInterval(cooldownTimer);line.remove();play.disabled=false;return;}line.textContent='Next Competitive match in '+countdown(me.cooldownUntil,now);};
  play.disabled=true;tick();cooldownTimer=setInterval(()=>{if(!box.isConnected||!box.closest('dialog')?.open)return clearInterval(cooldownTimer);tick();},1000);box.append(line);
 }
 box.append(play);
}
export function stopHero(){clearInterval(cooldownTimer);}

export function renderSeason(data){
 const strip=$('season-strip');strip.hidden=false;$('leaderboard-season').textContent=data.season||'Season 1';
 const left=data.seasonEnds?Math.ceil((data.seasonEnds-(data.now||Date.now()))/864e5):null;
 $('season-left').textContent=left===null?'':left<=1?'Last day':plural(left,'day')+' left';
 const ladder=$('tier-ladder');ladder.replaceChildren();
 const mine=data.mine,current=mine?.tier||null,best=mine?.season_tier||null,rewards=new Map((data.rewards||[]).map(r=>[r.tier,r.reward]));
 for(const t of data.tiers||[]){
  const li=el('li','tier-step tier-'+tierKey(t.name));li.append(el('span','tier-name',t.name),el('span','tier-floor',String(t.floor)));
  if(rewards.has(t.name)){const r=el('span','tier-reward');r.setAttribute('aria-hidden','true');li.append(r,el('span','sr-only',', reward: '+rewards.get(t.name)));}
  if(t.name===current){li.setAttribute('aria-current','step');li.append(el('span','sr-only',', your tier'));}
  else if(t.name===best)li.append(el('span','sr-only',', your best this season'));
  if(t.name===best)li.classList.add('best');
  ladder.append(li);
 }
 $('season-rewards').textContent=[...rewards].map(([tier,reward])=>tier+': '+reward).join(' · ');
}

export function standingRow(x,{onChallenge,showTier=true}={},paint){
 const li=el('li','standing'+(x.you?' you':''));
 const pos=el('span','standing-pos',x.rank?'#'+x.rank:'–');
 const face=el('span','friend-portrait standing-face');face.setAttribute('aria-hidden','true');paint?.(face,x.avatar,x.colour,x.username);
 const who=el('span','standing-who');const name=el('strong',null,x.username+(x.you?' (you)':''));const chip=badgeChip(x.badge);if(chip)name.append(' ',chip);
 const placed=x.rating!=null&&x.rank;
 who.append(name,el('span','standing-meta',placed?(showTier?x.tier+' · ':'')+record(x):'Placement '+(x.placement?.played??x.rated_games??0)+' of '+(x.placement?.of??5)));
 li.append(pos,face,who);
 li.append(el('span','standing-score',placed?String(x.rating):''));
 if(onChallenge&&x.tag&&!x.you){const b=el('button','standing-duel','Friendly Duel');b.type='button';b.setAttribute('aria-label','Challenge '+x.username+' to a friendly Duel, not rated');b.onclick=()=>onChallenge(x.tag,b);li.append(b);}
 return li;
}
export function renderEveryone(data,paint){
 const box=$('leaderboard-list');box.replaceChildren();const rows=data.rows||[];
 $('leaderboard-empty').hidden=!!rows.length;
 const placing=data.mine&&data.mine.rated_games<data.mine.placement.of;
 $('leaderboard-summary').textContent=rows.length?plural(data.ranked,'ranked player')+(placing?' · you join after placements':''):'';
 if(!rows.length)return;
 const withMine=[...rows];if(data.mine?.rank&&!rows.some(r=>r.you))withMine.push({...data.mine,you:true,gap:true});
 if(data.ranked<GROUP_BELOW){
  for(const t of [...(data.tiers||[])].reverse()){
   const group=withMine.filter(r=>r.tier===t.name);if(!group.length)continue;
   const h=el('h4','tier-head');h.append(tierBadge(t.name),el('span','tier-count',plural(group.length,'player')));
   const ol=el('ol','leaderboard-list');for(const r of group)ol.append(standingRow(r,{showTier:false},paint));box.append(h,ol);
  }
 }else{const ol=el('ol','leaderboard-list');for(const r of withMine){if(r.gap)ol.append(el('li','standing-gap','…'));ol.append(standingRow(r,{},paint));}box.append(ol);}
}
export function renderFriends(data,paint,onChallenge){
 const list=$('leaderboard-friends');list.replaceChildren();const friends=data.friends||[];
 for(const f of friends)list.append(standingRow(f,{onChallenge},paint));
 $('leaderboard-friends-empty').hidden=friends.some(f=>!f.you);
}
