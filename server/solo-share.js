// Shared Solo games (December 2026): a short code carries a Solo setup and the positions of its words in the
// server's answer lists, so a friend can play the same game on their own. Nothing is stored. The code is not the word
// in plain text (positions are scrambled), but it is a friendly-game code, not a secret.
const KINDS=['regular','custom','speed','chain'],TRIES=[3,4,5,6],LENS=[4,5,6,7],BITS=12,MASK=(1<<BITS)-1;
const ALPHABET='0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const scramble=i=>(i*2731+1709)&MASK,unscramble=x=>(((x-1709)&MASK)*3)&MASK; // 2731*3 ≡ 1 (mod 4096)
export const wordCount=kind=>kind==='speed'||kind==='chain'?10:1;

function checksum(bits){let s=7;for(let i=0;i<bits.length;i++)s=(s*31+bits[i]*(i+3))%32;return s;}
function push(bits,value,n){for(let i=n-1;i>=0;i--)bits.push((value>>i)&1);}

export function encodeShare(kind,setup,indexes){
 const k=KINDS.indexOf(kind),len=LENS.indexOf(setup?.len??5);if(k<0||len<0||indexes.length!==wordCount(kind)||indexes.some(i=>!Number.isInteger(i)||i<0||i>MASK))return null;
 const bits=[];push(bits,1,2);push(bits,k,2);push(bits,len,2);
 if(kind==='custom'){
  const tries=Math.max(0,TRIES.indexOf(setup.tries));push(bits,tries,2);
  for(const f of [setup.mixed,setup.lie,setup.hard,setup.hints!==false])bits.push(f?1:0);
  const L=LENS[len],T=TRIES[tries],cells=Array.from({length:T},(_,r)=>Array.from({length:L},(_,c)=>(setup.blocked?.[r]||[]).includes(c)?1:0)).flat();
  const any=cells.some(Boolean);bits.push(any?1:0);if(any)bits.push(...cells);
 }
 for(const i of indexes)push(bits,scramble(i),BITS);
 push(bits,checksum(bits),5);
 while(bits.length%5)bits.push(0);
 let code='';for(let i=0;i<bits.length;i+=5)code+=ALPHABET[parseInt(bits.slice(i,i+5).join(''),2)];
 return code;
}

export function decodeShare(raw){
 const text=String(raw||'').toUpperCase().replace(/[\s-]/g,'').replace(/O/g,'0').replace(/[IL]/g,'1');
 if(!text||text.length>40||[...text].some(c=>!ALPHABET.includes(c)))return null;
 const bits=[...text].flatMap(c=>{const v=ALPHABET.indexOf(c);return [4,3,2,1,0].map(i=>(v>>i)&1);});
 let at=0;const read=n=>{if(at+n>bits.length)throw Error('short');let v=0;for(let i=0;i<n;i++)v=v*2+bits[at++];return v;};
 try{
  if(read(2)!==1)return null;
  const kind=KINDS[read(2)],len=LENS[read(2)],setup={len,tries:6,blocked:[],mixed:false,lie:false,hard:false,hints:true};
  if(kind==='custom'){
   setup.tries=TRIES[read(2)];[setup.mixed,setup.lie,setup.hard,setup.hints]=[read(1),read(1),read(1),read(1)].map(Boolean);
   setup.blocked=Array.from({length:setup.tries},()=>[]);
   if(read(1))for(let r=0;r<setup.tries;r++)for(let c=0;c<len;c++)if(read(1))setup.blocked[r].push(c);
  }
  const indexes=Array.from({length:wordCount(kind)},()=>unscramble(read(BITS)));
  const body=bits.slice(0,at),sum=read(5);if(sum!==checksum(body))return null;
  if(bits.slice(at).some(Boolean)||bits.length-at>=5)return null;
  return {kind,setup,indexes};
 }catch{return null;}
}
