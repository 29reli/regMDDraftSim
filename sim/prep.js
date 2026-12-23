// Matchup-specific prep: pick 6 of the roster for this opponent and build sets from the FULL legal movepool.
const {E,dex,legalItem}=require('./core.js'); require('./table.js'); const fs=require('fs');
const N=E.length; for(const f of fs.readdirSync(__dirname).filter(f=>/^table\.\d+\.json$/.test(f))){ const t=JSON.parse(fs.readFileSync(__dirname+'/'+f)); for(const i in t) E[i].mat=t[i].map(s=>{const b=Buffer.from(s,'base64'); return new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));}); }
const sat=d=>Math.min(1,d)*.75+(d>=1?.25:0)+(d>=.5&&d<1?.05:0);
const BEST=[]; for(const e of E){ const b=new Float32Array(N); if(e.mat) for(const r of e.mat) for(let j=0;j<N;j++) if(r[j]>b[j]) b[j]=r[j]; BEST.push(b); }
const spe=e=>e.bs.spe+20+32; // max invested, neutral
const has=(e,m)=>e.pool.includes(m);
const ROLE=e=>e.role||(e.role={
  fo:has(e,'fakeout')&&e.n!=='Ditto', redir:has(e,'followme')||has(e,'ragepowder'), tw:has(e,'tailwind'), tr:has(e,'trickroom'), icy:has(e,'icywind')||has(e,'electroweb')||has(e,'bleakwindstorm'), intim:e.ab==='intimidate'||e.ab0==='intimidate',
  prank:e.ab==='prankster'||e.ab0==='prankster', wea:{drought:'sun',drizzle:'rain',sandstream:'sand',snowwarning:'snow'}[e.ab]||{drought:'sun',drizzle:'rain',sandstream:'sand',snowwarning:'snow'}[e.ab0]||null, terr:{grassysurge:'grassy',electricsurge:'electric',psychicsurge:'psychic',mistysurge:'misty'}[e.ab]||null, para:has(e,'thunderwave'), wisp:has(e,'willowisp'), sleep:has(e,'spore')||has(e,'sleeppowder'), hh:has(e,'helpinghand'), screens:has(e,'auroraveil')||(has(e,'reflect')&&has(e,'lightscreen')), snarl:has(e,'snarl'), wg:has(e,'wideguard'), pblock:['armortail','queenlymajesty','dazzling'].includes(e.ab) });
const WUSE={swiftswim:'rain',chlorophyll:'sun',sandrush:'sand',slushrush:'snow',solarpower:'sun'};
// pair value: +offence -defence with speed
function pairV(i,j){ const o=BEST[i][j], d=BEST[j][i]; const fast=spe(E[i])>spe(E[j])?1:spe(E[i])===spe(E[j])?.5:0; return sat(o)-sat(d)+.25*(fast-.5)*(o>.3?1:.5); }
let PV=null; function pvTable(){ if(PV) return PV; PV=E.map((e,i)=>{const r=new Float32Array(N); for(let j=0;j<N;j++) r[j]=pairV(i,j); return r;}); return PV; }
const SPRE=['heatwave','rockslide','dazzlinggleam','earthquake','hypervoice','blizzard','muddywater','discharge','makeitrain','surf','bleakwindstorm','eruption','waterspout','icywind','snarl'];
const MV=fs.existsSync(__dirname+'/movevals.json')?JSON.parse(fs.readFileSync(__dirname+'/movevals.json')):{};
for(const e of E) e.sm=e.pool.filter(m=>dex.moves.get(m).category==='Status'&&m!=='transform');
const WMV={raindance:'rain',sunnyday:'sun',sandstorm:'sand',snowscape:'snow'};
// context flags a move's value may depend on
function ctxOf(e,opp,w,opts){ let ow=0; const ws={}; opp.forEach((j,x)=>{const r=ROLE(E[j]).wea; if(r){ow+=w[x]; ws[r]=1;}}); const os=opp.reduce((a,j,x)=>a+w[x]*(E[j].bs.atk>E[j].bs.spa?1:0),0); return {wx:ow>.12?1:0,ws,phys:os>.5?1:0,slow:e.bs.spe<=65?1:0,mates:(opts&&opts.mates)||[],prank:ROLE(e).prank?1:0,tr:opts&&opts.tr?1:0,tw:opts&&opts.need&&opts.need.tw?1:0}; }
function ctxKey(m,cx){ if(WMV[m]) return (cx.wx&&!cx.ws[WMV[m]]?'deny':'none')+(cx.mates.some(z=>WUSE[z.ab]===WMV[m]||WUSE[z.ab0]===WMV[m])?'+abuse':''); if(m==='trickroom') return cx.slow?'slow':'fast'; if(cx.prank) return 'prank'; const x=dex.moves.get(m); if(x.status==='brn'||['charm','featherdance','reflect','strengthsap','intimidate'].includes(m)) return cx.phys?'phys':'spec'; if(['lightscreen','eerieimpulse'].includes(m)) return cx.phys?'phys':'spec'; return 'any'; }
function mvVal(e,m,cx,off){ const k=ctxKey(m,cx); const r=MV[m]; let v=r?(r[k]!==undefined?r[k]:r.all):undefined; const own=MV['@'+e.n]&&MV['@'+e.n][m]; if(v===undefined) v=m==='protect'?.19:.10; if(own!==undefined) v+=own; return v; }
// base strength prior used for prep decisions
function base(e){ return e.str!==undefined?e.str:(e.p-6)*.035; }
const ITEMS=[...legalItem].filter(i=>{const x=dex.items.get(i); return !x.megaStone&&!(x.itemUser&&!x.itemUser.some(u=>E.some(e=>e.base.name===u||e.s.name===u)));});
for(const e of E) e.abs=[...new Set(Object.values(e.base.abilities).map(a=>dex.abilities.get(a).id))];
function pickAbility(e,rng,explore){ const v=MV['#'+e.n]||{}; let b=e.ab0,bv=(v[e.ab0]!==undefined?v[e.ab0]:0)+.03; for(const a of e.abs){ const x=v[a]!==undefined?v[a]:-.05; if(x>bv){bv=x;b=a;} } if(explore&&e.abs.length>1&&rng()<explore*.6){ const o=e.abs.filter(a=>a!==b); return [o[Math.floor(rng()*o.length)],b]; } return [b,null]; }
function pickSet(e,opp,w,rng,used,opts){ // returns {moves,item,evs,nature,ab,val}
  const n=opp.length; const R=ROLE(e); const moves=[]; if(e.n==='Ditto') return {moves:['transform'],item:used.has('choicescarf')?'focussash':'choicescarf',evs:{hp:32,atk:0,def:16,spa:0,spd:18,spe:0},nature:'Bold',ab:'imposter',val:0};
  // physical vs special totals
  const cur=new Float32Array(n); const kind=k=>dex.moves.get(e.dm[k]).category; let atk=0,spa=0; 
  const nat={Physical:1,Special:1};
  e.mat.forEach((r,k)=>{ let s=0; for(let x=0;x<n;x++) s+=w[x]*Math.min(1.1,r[opp[x]]); if(kind(k)==='Physical') atk=Math.max(atk,s); else spa=Math.max(spa,s); });
  const main=atk>=spa?'Physical':'Special';
  const gain=(k)=>{ const r=e.mat[k]; const f=kind(k)===main?1.1:.88; let g=0; const M=dex.moves.get(e.dm[k]); const sp=SPRE.includes(e.dm[k])?1.12:1; for(let x=0;x<n;x++){ const d=r[opp[x]]*f*sp; const v=sat(d); if(v>cur[x]) g+=w[x]*(v-cur[x]); } if(M.priority>0) g+=.035; return g; };
  const take=k=>{ const r=e.mat[k]; const f=kind(k)===main?1.1:.88; for(let x=0;x<n;x++) cur[x]=Math.max(cur[x],sat(r[opp[x]]*f)); moves.push(e.dm[k]); };
  let off=0; const ks=e.dm.map((_,k)=>k);
  const nd=()=>{ let b=-1,bg=-1; for(const k of ks){ if(moves.includes(e.dm[k])) continue; const g=gain(k)*(1+.08*rng()); if(g>bg){bg=g;b=k;} } return [b,bg]; };
  if(e.n==='Palafin'&&has(e,'flipturn')){ const k=e.dm.indexOf('flipturn'); take(k); } if(e.n==='Tatsugiri'){ }
  for(let t=0;t<2;t++){ const [k,g]=nd(); if(k>=0&&g>.0){ take(k); off+=g; } }
  // utility candidates
  const U=[]; const bulk=(e.bs.hp+75)*(e.bs.def+e.bs.spd+40)/2e4; const oppPhys=opp.reduce((a,j,x)=>a+w[x]*(E[j].bs.atk>E[j].bs.spa?1:0),0); const slow=e.bs.spe<=65; const need=opts.need||{};
  // EVERY legal status move competes for a slot. Its value is learned from randomised simulations (movevals.json), by context; no hand-picked list.
  const cx=ctxOf(e,opp,w,opts); for(const m of e.sm){ U.push([m,mvVal(e,m,cx,off)]); }
  U.forEach(u=>u[1]*=(1+.25*(rng()-.5))); U.sort((a,b)=>b[1]-a[1]);
  let uv=0, ui=0; while(moves.length<4){ const [k,g]=nd(); const u=U[ui]; const g2=g*(moves.length>=3?1:1.1); if(u&&(u[1]>g2||k<0)){ const PT=['protect','kingsshield','banefulbunker','spikyshield','detect']; if(!moves.includes(u[0])&&!(PT.includes(u[0])&&moves.some(z=>PT.includes(z)))){ moves.push(u[0]); uv+=u[1]*(u[0]==='protect'?.5:1);} ui++; } else if(k>=0){ take(k); off+=g; } else break; }
  if(!moves.length) moves.push(e.pool[0]);
  let rnd=null; if(opts.explore&&rng()<opts.explore){ const c=e.pool.filter(m=>!moves.includes(m)); if(c.length){ rnd=c[Math.floor(rng()*c.length)]; if(moves.length<4) moves.push(rnd); else { const out=moves[3-Math.floor(rng()*2)]; moves[moves.indexOf(out)]=rnd; rnd=rnd+'<'+out; } } }
  const status=moves.some(m=>dex.moves.get(m).category==='Status'), prot=moves.includes('protect'), nstat=moves.filter(m=>dex.moves.get(m).category==='Status').length;
  // defence
  let def=0, sfast=0; for(let x=0;x<n;x++){ def+=w[x]*sat(BEST[opp[x]][e.i]*.95); sfast+=w[x]*(spe(e)>spe(E[opp[x]])?1:0); }
  // item
  const it=[]; if(!e.stone){ const frail=bulk<1.05; const add=(id,v)=>{ if(legalItem.has(id)&&!used.has(id)) it.push([id,v*(1+.3*(rng()-.5))]); };
    if(!status&&nstat===0){ add('assaultvest',.16+bulk*.03); add(main==='Physical'?'choiceband':'choicespecs',.12+.1*off); if(e.bs.spe>=60) add('choicescarf',.10+.18*Math.max(0,.75-sfast)*off*1.6); }
    add('focussash',frail?.17:.06); add('sitrusberry',.08+bulk*.05); add('lifeorb',off*.21); add('leftovers',.05+bulk*.025); 
    const main1=dex.moves.get(moves[0]).type; const TI={Fire:'charcoal',Water:'mysticwater',Grass:'miracleseed',Electric:'magnet',Ice:'nevermeltice',Fighting:'blackbelt',Poison:'poisonbarb',Ground:'softsand',Flying:'sharpbeak',Psychic:'twistedspoon',Bug:'silverpowder',Rock:'hardstone',Ghost:'spelltag',Dragon:'dragonfang',Dark:'blackglasses',Steel:'metalcoat',Fairy:'fairyfeather',Normal:'silkscarf'}; add(TI[main1],off*.15); add('expertbelt',off*.12); if(e.n==='Pikachu') add('lightball',.5); if(moves.includes('auroraveil')||moves.includes('reflect')) add('lightclay',.2); add('rockyhelmet',.03+bulk*.02); add('widelens',.05); add('whiteherb',.04); add('lumberry',.05); if(e.ab==='unburden'||e.ab0==='unburden') { add('whiteherb',.16); if(opts.grassy) add('grassyseed',.22); if(opts.psy) add('psychicseed',.2);} if(e.ab0==='guts'||e.ab0==='toxicboost') add(e.ab0==='guts'?'flameorb':'toxicorb',.2);
    for(const id of ITEMS) if(!it.some(z=>z[0]===id)) add(id,(MV['%items']&&MV['%items'][id])||0.02);
    const lv=MV['%items']||{}, own=MV['%'+e.n]||{}; for(const z of it) z[1]+=(lv[z[0]]!==undefined&&lv['~n']?lv[z[0]]*.5:0)+(own[z[0]]||0); it.sort((a,b)=>b[1]-a[1]); }
  let rit=null; if(!e.stone&&opts.explore&&rng()<opts.explore*.5){ const c=ITEMS.filter(i=>!used.has(i)); rit=c[Math.floor(rng()*c.length)]; }
  const item=e.stone||rit||(it[0]&&it[0][0])||''; const [ab1,abDef]=pickAbility(e,rng,opts.explore); 
  const st=main==='Physical'?'atk':'spa', fastRole=(e.bs.spe>=70&&!opts.tr)||item==='choicescarf'; const mixed=moves.some(m=>dex.moves.get(m).category==='Physical')&&moves.some(m=>dex.moves.get(m).category==='Special');
  let evs={hp:0,atk:0,def:0,spa:0,spd:0,spe:0}, nature; const support=off<.33||nstat>=3;
  if(support){ evs.hp=32; evs[oppPhys>.5?'def':'spd']=22; evs[oppPhys>.5?'spd':'def']=12; nature=oppPhys>.5?'Bold':'Calm'; if(main==='Physical') nature=oppPhys>.5?'Impish':'Careful'; }
  else if(fastRole){ evs[st]=32; evs.spe=32; evs.hp=2; const speedNat=e.bs.spe>=85&&rng()<.6; nature=mixed?(speedNat?(st==='atk'?'Naive':'Hasty'):(st==='atk'?'Naughty':'Mild')):(speedNat?(st==='atk'?'Jolly':'Timid'):(st==='atk'?'Adamant':'Modest')); }
  else { evs[st]=32; evs.hp=32; evs[oppPhys>.5?'def':'spd']=2; nature=opts.tr&&e.bs.spe<=65?(st==='atk'?'Brave':'Quiet'):(st==='atk'?'Adamant':'Modest'); if(mixed&&nature==='Adamant') nature='Naughty'; if(mixed&&nature==='Modest') nature='Mild'; }
  return {rnd,cx:rnd?ctxKey(rnd.split('<')[0],cx):null,moves,item,evs,nature,ab:ab1,rab:abDef?ab1+'<'+abDef:null,rit:rit?rit+'<'+((it[0]&&it[0][0])||''):null,val:off-.85*def+uv*.9+.18*sfast,off,def,uv,sfast}; }
function weights(opp){ let s=0; const w=opp.map(j=>{const v=Math.exp(3.0*base(E[j])); s+=v; return v;}); return w.map(x=>x/s); }
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}}
// choose 6
function prepTeam(roster,opp,rng,noise=.12,force=-1,explore=0){
  const w=weights(opp); const sc=roster.map(i=>{ const e=E[i]; const s=pickSet(e,opp,w,rng,new Set(),{need:{tw:1,tr:1}}); return {i,e,v:s.val+1.0*base(e)+noise*(rng()+rng()-1)*2+(i===force?9:0)}; }).sort((a,b)=>b.v-a.v);
  const six=[]; const nums=new Set(); let megas=0; const R={}; const pool=sc.slice();
  while(six.length<6&&pool.length){ let bi=-1,bv=-1e9; pool.forEach((x,k)=>{ if(nums.has(x.e.num)) return; let v=x.v; const r=ROLE(x.e); if(x.e.mega){ if(megas>=2) return; if(megas===1) v-=.22; if(megas===0) v+=.10; }
      if(r.fo&&!R.fo) v+=.10; if((r.tw||r.tr||r.icy)&&!R.sc) v+=.12; if(r.redir&&!R.redir) v+=.06; if(r.intim&&!R.intim) v+=.06;
      for(const y of six){ const u1=WUSE[x.e.ab]||WUSE[x.e.ab0], u2=WUSE[y.e.ab]||WUSE[y.e.ab0]; const wy=ROLE(y.e).wea; if((u1&&u1===wy)||(u2&&u2===r.wea)) v+=.22; if(r.wea&&wy&&r.wea!==wy) v-=.12; if((x.e.n==='Dondozo'&&y.e.n==='Tatsugiri')||(x.e.n==='Tatsugiri'&&y.e.n==='Dondozo')) v+=.55; if(ROLE(y.e).terr==='psychic'&&has(x.e,'expandingforce')||r.terr==='psychic'&&has(y.e,'expandingforce')) v+=.12; if(x.e.types.some(t=>y.e.types.includes(t))) v-=.03; }
      if(v>bv){bv=v;bi=k;} });
    if(bi<0) break; const x=pool.splice(bi,1)[0]; six.push(x); nums.add(x.e.num); if(x.e.mega) megas++; const r=ROLE(x.e); if(r.fo) R.fo=1; if(r.tw||r.tr||r.icy) R.sc=1; if(r.redir) R.redir=1; if(r.intim) R.intim=1; }
  // speed plan
  const avgS=six.reduce((a,x)=>a+x.e.bs.spe,0)/six.length, oS=opp.reduce((a,j,k)=>a+w[k]*E[j].bs.spe,0); const canTR=six.some(x=>ROLE(x.e).tr), canTW=six.some(x=>ROLE(x.e).tw); const tr=canTR&&avgS<oS-12&&six.filter(x=>x.e.bs.spe<=65).length>=3;
  const opt={explore,mates:six.map(x=>x.e),need:{tw:canTW&&!tr,tr:tr?1:0},tr,grassy:six.some(x=>x.e.ab==='grassysurge'),psy:six.some(x=>x.e.ab==='psychicsurge')};
  const used=new Set(six.filter(x=>x.e.stone).map(x=>x.e.stone)); six.sort((a,b)=>b.v-a.v);
  for(const x of six){ x.set=pickSet(x.e,opp,w,rng,used,opt); if(x.set.item) used.add(x.set.item); }
  return six; }
// Battle Bond only works on the Greninja-Bond form, which Showdown picks for you when the ability is chosen
function toPS(six){ return six.map(x=>({name:'m'+x.i,species:x.set.ab==='battlebond'&&x.e.base.name==='Greninja'&&!process.env.INERT?'Greninja-Bond':x.e.base.name,item:x.set.item,ability:x.set.ab,moves:x.set.moves,nature:x.set.nature,evs:x.set.evs,ivs:{hp:31,atk:31,def:31,spa:31,spd:31,spe:31},level:50,gender:x.e.base.gender||''})); }
// choose 4 of 6 + leads, given the opponent's revealed 6
function choose4(six,oppSix,rng,noise=.10,force=-1){
  const opp=oppSix.map(x=>x.i), w=weights(opp); const PVt=pvTable(); const val=six.map(x=>{ let v=0; opp.forEach((j,k)=>v+=w[k]*(x.set.moves[0]==='transform'?0:PVt[x.i][j])); return v*.6+x.set.val*.5+base(x.e)+noise*(rng()-.5)*2+(x.i===force?9:0); });
  let best=null,bv=-1e9; const n=six.length; for(let a=0;a<n;a++)for(let b=a+1;b<n;b++)for(let c=b+1;c<n;c++)for(let d=c+1;d<n;d++){ const s=[a,b,c,d]; let v=val[a]+val[b]+val[c]+val[d]; const me=s.filter(k=>six[k].e.mega).length; if(me===0) v-=.12; if(me>=2) v-=.35; const has=f=>s.some(k=>f(ROLE(six[k].e),six[k].set.moves)); if(has((r,m)=>m.includes('fakeout'))) v+=.10; if(has((r,m)=>m.includes('tailwind')||m.includes('trickroom')||m.includes('icywind')||m.includes('electroweb'))) v+=.10; if(has((r,m)=>m.includes('followme')||m.includes('ragepowder'))) v+=.06;
    { const nm=s.map(k=>six[k].e.n); if(nm.includes('Dondozo')&&nm.includes('Tatsugiri')) v+=.5; else if(nm.includes('Tatsugiri')&&six[s[nm.indexOf('Tatsugiri')]].set.ab==='commander') v-=.05; } for(const k of s){ const u=WUSE[six[k].e.ab]||WUSE[six[k].e.ab0]; if(u) v+=s.some(q=>ROLE(six[q].e).wea===u)?.15:-.10; } if(v>bv){bv=v;best=s;} }
  if(!best) best=six.map((_,k)=>k).slice(0,4);
  const dz=best.some(k=>six[k].e.n==='Dondozo')&&best.some(k=>six[k].e.n==='Tatsugiri')?(rng()<.5?.8:-.8):0; const lead=k=>{ const m=six[k].set.moves, r=ROLE(six[k].e); return (m.includes('fakeout')?.25:0)+(m.includes('tailwind')?.25:0)+(m.includes('trickroom')?.22:0)+(m.includes('followme')||m.includes('ragepowder')?.15:0)+(r.wea||r.terr?.12:0)+(m.includes('auroraveil')||m.includes('reflect')?.15:0)+val[k]*.4+rng()*.15+(six[k].e.n==='Dondozo'||six[k].e.n==='Tatsugiri'?dz:0)+(six[k].e.n==='Palafin'?.35:0); };
  best.sort((a,b)=>lead(b)-lead(a)); return best; }
module.exports={E,BEST,pvTable,prepTeam,toPS,choose4,mulberry,ROLE,WUSE,pickSet,weights,base,sat};
