// Builds the Solo word lists for 4, 6 and 7 letters from SCOWL-derived word files (Debian packages
// wamerican-small, wamerican-large and wbritish-large, version 2020.12.07). Usage:
//   node scripts/solo-words.mjs <american-english-small> <american-english-large> <british-english-large>
// Allowed guesses: every lowercase a–z word of that length in the two large lists (same policy as the
// five-letter list). Secret answers: the small (common) American list, minus plain inflections
// (plurals, -ed, -ing forms of a listed word), Roman numerals and the blocklist below. Review the
// answer files by eye before a wider launch; this filter is automatic.
import fs from 'node:fs';
const [small,american,british]=process.argv.slice(2).map(p=>new Set(fs.readFileSync(p,'utf8').split('\n').map(w=>w.trim()).filter(w=>/^[a-z]+$/.test(w))));
if(!british){console.error('Pass the three word files.');process.exit(1);}
const large=new Set([...american,...british]);
const roman=/^(?=.)m{0,3}(cm|cd|d?c{0,3})(xc|xl|l?x{0,3})(ix|iv|v?i{0,3})$/,romanWords=new Set(['mild','mill','dill','civil','livid','vivid','mimic','civic','lid','mix','dim','mid','ill','did','mm']);
// Not suitable as a secret answer: slurs, sexual or crude words, and a few grim ones. Guesses are not filtered.
const blocked=new Set(`anal anus arse butt clit cock coon crap cums cunt damn dago dick dike dyke fags fuck gook hell homo jerk jism jizz kike kink kunt lust muff nazi nude orgy paki piss poof poop porn pube puke rape scum sexy shag shit slag slut smut spic tits turd twat wank wetback whore wops
abuser bastard bitchy bloody boners boobie bugger butler chinks climax coitus condom cooter corpse cranky cretin cuckold darkie dildos enemas erotic faeces faggot feces fellate fondle fucked fucker gringo groped harlot heroin hooker horny incest jigabo kinky kraut lecher lesbos lolita molest moron murder nazism negro nigger nipple nooky nudist nudity orgasm pecker pedo penile penis phallus pimped pissed pisser prick pubes pubic queers racist rapist rectum retard sadism semen sexism sexist sexpot shitty slaver sleaze sodomy spastic suicide tampon testes tittie titties tranny turds vagina vulva wanker wetnurse whored whores
abortion asshole bastard bigoted bitches blowjob bollock bondage boobies breasts bukkake bullshit buttock castrate cocaine condoms coolie cripple cumming dickhead dildoes douche ejaculate erotica fagging faggots fascist felatio fuckers fucking genital genitals goddamn handjob harlots hookers horniest hussies incests jackass junkie kinkier lesbian lesbians lynched lynching molests morgue murders nazis negroes niggers nipples nympho orgasms orgies panties pervert phallic pissing pornos prickly raping rapists redneck retards rimming scrotum seduce sexiest shemale shitted slavery sleazes sluttish sodomize sperms strumpet suicide swinger terrorist testicle torture tramps trannie urinate vaginal vaginas virgins wankers whoring`.split(/\s+/));
const keepEst=new Set(['forest','digest','modest','honest','invest','arrest','contest','protest','request','harvest','interest','behest','detest','infest','attest','conquest','suggest','earnest','tempest','dearest']),odd=new Set(['fora','forbad','outran','thou','thee','thine','doth','hath','shalt','wast','wert','ye','bowlder','chidden','gooiest','fuze']);
const base=w=>{const has=s=>s.length>=3&&large.has(s);
  if(w.endsWith('ies')&&has(w.slice(0,-3)+'y'))return true;
  if(w.endsWith('s')&&!/(ss|us|is)$/.test(w)&&(has(w.slice(0,-1))||(w.endsWith('es')&&has(w.slice(0,-2)))))return true;
  if(w.endsWith('ied')&&has(w.slice(0,-3)+'y'))return true;
  if(w.endsWith('ed')&&(has(w.slice(0,-2))||has(w.slice(0,-1))||(w.at(-3)===w.at(-4)&&has(w.slice(0,-3)))))return true;
  if(w.endsWith('ing')&&(has(w.slice(0,-3))||has(w.slice(0,-3)+'e')||(w.at(-4)===w.at(-5)&&has(w.slice(0,-4)))))return true;
  // comparatives and superlatives (gaunter, waxiest), -men plurals, and a few forms the rules above miss
  if(w.endsWith('est')&&!keepEst.has(w)&&(has(w.slice(0,-3))||has(w.slice(0,-2))||has(w.slice(0,-4)+'y')||(w.at(-4)===w.at(-5)&&has(w.slice(0,-4)))))return true;
  if(w.endsWith('er')&&large.has(w.slice(0,-2)+'est'))return true;
  if(w.endsWith('ier')&&has(w.slice(0,-3)+'y')&&large.has(w.slice(0,-3)+'iest'))return true;
  if(w.endsWith('men')&&large.has(w.slice(0,-3)+'man'))return true;
  // British spellings where the American one is listed (player-facing text is American English)
  if(w.endsWith('our')&&american.has(w.slice(0,-3)+'or'))return true;
  if(w.endsWith('re')&&american.has(w.slice(0,-2)+'er'))return true;
  if(/is(e|ed|es|ing)$/.test(w)&&american.has(w.replace(/is(e|ed|es|ing)$/,'iz$1')))return true;
  return odd.has(w);};
const out={};
for(const n of [4,6,7]){
  const allowed=[...large].filter(w=>w.length===n).sort();
  const answers=[...small].filter(w=>w.length===n&&/[aeiouy]/.test(w)&&!(roman.test(w)&&!romanWords.has(w))&&!blocked.has(w)&&!base(w)).sort();
  out[n]={answers:answers.length,allowed:allowed.length};
  fs.writeFileSync(`public/words-en-${n}.json`,JSON.stringify({allowed}));
  fs.writeFileSync(`server/answers-en-${n}.js`,`// Solo secret answers, ${n} letters. Built by scripts/solo-words.mjs; kept on the server.\nexport default ${JSON.stringify(answers)};\n`);
}
console.log(out);
