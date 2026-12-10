// Draws the Lexivanto logo files (December 2026: the fox with the L tile) and writes them into public/.
// Run:  NODE_PATH=<folder with playwright> node scripts/brand-assets.cjs   then  npm run build
// Needs Playwright with Chromium (not a project dependency; it is only used to draw the files).
// The art is original to Lexivanto. The fox is the same drawing as public/fox.js; the letter uses Dela Gothic One.
// Small sizes (top bar, browser tab, guide pages) show the fox head alone: the tile is unreadable below about 40 px.
// Browser tabs and search results use favicon-fox.png and favicon.ico: fixed names (never versioned) on mint, as Google asks.
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const PUB=path.join(__dirname,'..','public');
const C={mint:'#52d9a2',cream:'#fff6e3',raised:'#fffdf7',ink:'#1b1436',tomato:'#ff5436'};
const tile=(cx,cy,s,rot,ch,o)=>{const x=cx-s/2,y=cy-s/2,r=s*.13;
  return `<g transform="rotate(${rot} ${cx} ${cy})"><rect x="${x+o.sh}" y="${y+o.sh}" width="${s}" height="${s}" rx="${r}" fill="${C.ink}" stroke="${C.ink}" stroke-width="${o.sw}"/><rect x="${x}" y="${y}" width="${s}" height="${s}" rx="${r}" fill="${C.raised}" stroke="${C.ink}" stroke-width="${o.sw}"/><text x="${cx}" y="${cy+o.fs*.355}" text-anchor="middle" font-family="Dela Gothic One" font-size="${o.fs}" fill="${C.ink}">${ch}</text></g>`;};
// The fox tile's centre (58,72) in its own 120 box lands on (cx,cy), scaled by k.
const fox=(k,cx,cy,shadow=true)=>`<g transform="translate(${cx-58*k} ${cy-72*k}) scale(${k})" stroke-linejoin="round" stroke-linecap="round"><g transform="rotate(-4 58 72)">${shadow?`<rect x="24" y="38" width="80" height="80" rx="10" fill="${C.ink}"/>`:''}<path d="M22 44 L26 6 L52 34 Z" fill="${C.tomato}" stroke="${C.ink}" stroke-width="5"/><path d="M29 36 L30 18 L43 32 Z" fill="${C.cream}"/><path d="M94 44 L90 6 L64 34 Z" fill="${C.tomato}" stroke="${C.ink}" stroke-width="5"/><path d="M87 36 L86 18 L73 32 Z" fill="${C.cream}"/><rect x="18" y="32" width="80" height="80" rx="10" fill="${C.tomato}" stroke="${C.ink}" stroke-width="6"/><path d="M20 82 Q38 78 58 96 Q78 78 96 82 L96 102 Q96 110 88 110 L28 110 Q20 110 20 102 Z" fill="${C.cream}" stroke="${C.ink}" stroke-width="4"/><path d="M53 80 L63 80 L58 85 Z" fill="${C.ink}" stroke="${C.ink}" stroke-width="3"/><ellipse cx="44" cy="66" rx="4.5" ry="6" fill="${C.ink}"/><ellipse cx="72" cy="66" rx="4.5" ry="6" fill="${C.ink}"/><circle cx="45.5" cy="63.5" r="1.5" fill="${C.cream}"/><circle cx="73.5" cy="63.5" r="1.5" fill="${C.cream}"/><path d="M50 88 Q58 95 66 88" fill="none" stroke="${C.ink}" stroke-width="5"/></g></g>`;
const MARK=fox(3,204,238)+tile(340,368,186,5,'L',{sw:13,sh:14,fs:140});
// Full-bleed square: phones and stores cut the corner shape themselves. scale<1 keeps the art inside Android's safe circle.
const icon=(scale=.94)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="${C.mint}"/><g transform="translate(256 256) scale(${scale}) translate(-256 -256)">${MARK}</g></svg>`;
const HEAD=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 1 116 116">${fox(1,58,72,false)}</svg>`;
const FAV=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 116 116"><rect width="116" height="116" fill="${C.mint}"/><g transform="translate(58 60) scale(.84) translate(-58 -59)">${fox(1,58,72,false)}</g></svg>`;
// An .ico file may hold a PNG image directly: 6-byte header, one 16-byte entry, then the PNG.
const ico=(png,size)=>{const h=Buffer.alloc(22);h.writeUInt16LE(0,0);h.writeUInt16LE(1,2);h.writeUInt16LE(1,4);h.writeUInt8(size,6);h.writeUInt8(size,7);h.writeUInt16LE(1,10);h.writeUInt16LE(32,12);h.writeUInt32LE(png.length,14);h.writeUInt32LE(22,18);return Buffer.concat([h,png]);};
const fonts=fs.readFileSync(path.join(PUB,'fonts.css'),'utf8');
const page=inner=>`<style>${fonts}html,body{margin:0}svg{display:block;width:100%;height:100%}</style>${inner}`;
const OG=`<div style="width:1200px;height:630px;background:${C.mint};color:${C.ink};position:relative;overflow:hidden;font-family:'Atkinson Hyperlegible Next',system-ui,sans-serif">
<div style="position:absolute;left:72px;top:64px;display:flex;align-items:center;gap:14px;transform:rotate(-2deg)"><div style="width:76px;height:76px">${HEAD}</div><span style="font:400 54px/1 'Dela Gothic One';letter-spacing:-.01em">Lexivanto</span></div>
<div style="position:absolute;left:72px;top:208px;font:400 88px/1.08 'Dela Gothic One';letter-spacing:-.01em">Word games<br>for two</div>
<div style="position:absolute;left:72px;top:436px;font:700 36px/1.3 'Atkinson Hyperlegible Next',system-ui,sans-serif">Duel, race or team up in Co-op.<br>Free in your browser.</div>
<div style="position:absolute;right:36px;top:75px;width:480px;height:480px"><svg viewBox="0 0 512 512">${MARK}</svg></div></div>`;
(async()=>{
  const b=await chromium.launch();
  const shot=async(html,w,h,file,omit=false)=>{const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:1});await p.setContent(page(html));await p.evaluate(()=>document.fonts.ready);
    if(html.includes('<text')||html.includes('Dela Gothic'))if(!await p.evaluate(()=>document.fonts.check("40px 'Dela Gothic One'")))throw new Error('Display font did not load');
    await p.waitForTimeout(200);await p.screenshot({path:path.join(PUB,file),omitBackground:omit});await p.close();};
  await shot(icon(),512,512,'icon-512.png');
  await shot(icon(),192,192,'icon-192.png');
  await shot(icon(),180,180,'apple-touch-icon.png');
  await shot(icon(.7),512,512,'icon-maskable-512.png');
  await shot(OG,1200,630,'og-image.png');
  await shot(icon(),180,180,'apple-touch-icon-fox.png');
  await shot(FAV,96,96,'favicon-fox.png');
  await shot(FAV,48,48,'favicon-48.tmp.png');
  fs.writeFileSync(path.join(PUB,'favicon.ico'),ico(fs.readFileSync(path.join(PUB,'favicon-48.tmp.png')),48));fs.rmSync(path.join(PUB,'favicon-48.tmp.png'));
  // Fox head: SVG master plus a WebP for the pages that already link lexivanto-logo.webp.
  fs.writeFileSync(path.join(PUB,'lexivanto-logo.svg'),HEAD+'\n');
  const p=await b.newPage({viewport:{width:192,height:192},deviceScaleFactor:1});await p.setContent(page(HEAD));
  const webp=await p.evaluate(async svg=>{const img=new Image();img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg.replace('<svg ','<svg width="192" height="192" '));await img.decode();
    const c=document.createElement('canvas');c.width=c.height=192;c.getContext('2d').drawImage(img,0,0,192,192);return c.toDataURL('image/webp',.92).split(',')[1];},HEAD);
  fs.writeFileSync(path.join(PUB,'lexivanto-logo.webp'),Buffer.from(webp,'base64'));
  await b.close();console.log('Logo files written to public/.');
})();
