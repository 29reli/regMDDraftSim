// Precompute dmg[i][move][j] for every entry pair over the full legal movepool.
const {E,dex,Battle,FORMAT}=require('./core.js'); const {calc}=require('./dmg.js'); const fs=require('fs');
const pika=JSON.parse(fs.readFileSync((fs.existsSync(__dirname+'/data/pika.json')?__dirname+'/data/pika.json':__dirname+'/../pika.json'))); const rb=JSON.parse(fs.readFileSync(require('./core.js').PS+'/data/random-battles/champions/doubles-sets.json'));
const abName=n=>dex.abilities.get(n).id;
function pickAb(e){ // ability before mega (for megas) & after
  const sp=e.base; const legal=Object.values(sp.abilities).map(a=>dex.abilities.get(a).id); const P=pika[e.s.name.replace('Meowstic-M-Mega','Meowstic-Mega')]||{}; let a=null;
  for(const f of ['championstournaments','gen9championsvgc2026regmd']) if(!a&&P[f]&&P[f].src===f&&P[f].ab.length){ a=P[f].ab.map(x=>abName(x[0])).find(x=>legal.includes(x)); }
  if(!a){ const r=rb[e.s.id]||rb[sp.id]; if(r) a=r.sets.flatMap(s=>s.abilities.map(abName)).find(x=>legal.includes(x)); }
  return a||legal[0]; }
for(const e of E){ e.ab0=pickAb(e); e.ab=e.mega?dex.abilities.get(e.s.abilities[0]).id:e.ab0; }
const WE={drought:'sunnyday',drizzle:'raindance',sandstream:'sandstorm',snowwarning:'snowscape',orichalcumpulse:'sunnyday'}; const TE={grassysurge:'grassyterrain',electricsurge:'electricterrain',psychicsurge:'psychicterrain',mistysurge:'mistyterrain'};
const SKIP=new Set('focuspunch dreameater lastresort snore belch synchronoise futuresight doomdesire fakeout counter mirrorcoat metalburst comeuppance endeavor finalgambit bide fling naturalgift spitup beatup present magnitude hiddenpower guillotine horndrill fissure sheercold struggle skydrop fly dig dive bounce phantomforce shadowforce skyattack razorwind skullbash geomancy frenzyplant hydrocannon blastburn meteorassault prismaticlaser eternabeam roaroftime hyperbeam gigaimpact rockwrecker mudslap'.split(' '));
const FAC={suckerpunch:.75,thunderclap:.75,firstimpression:.45,explosion:.55,selfdestruct:.55,mistyexplosion:.55,steelbeam:.75,mindblown:.75,dracometeor:.85,overheat:.85,leafstorm:.85,fleurcannon:.85,psychoboost:.85,makeitrain:.92,superpower:.9,hammerarm:.97,upperhand:.4,solarbeam:.5,solarblade:.5,electroshot:.5,meteorbeam:.5,outrage:.75,petaldance:.75,thrash:.75,ragingfury:.75,doubleedge:.95,headsmash:.85,chloroblast:.8,waterspout:.85,eruption:.85,dragonenergy:.85,gigatonhammer:.75,bloodmoon:.75,facade:.8,storedpower:.8,reversal:.5,flail:.5,grassknot:1,lowkick:1,clangingscales:.95,hypervoice:1};
const EF={'Tatsugiri-Mega':1.5,'Regigigas':.55}; const mvIdx={}; const mvList=[];
for(const e of E){ e.dm=e.pool.filter(m=>{const x=dex.moves.get(m); return x.category!=='Status'&&!SKIP.has(m);}); }
if(require.main===module){ const mk=(e,atk)=>({name:'x'+e.i,species:(e.n==='Palafin'?'Palafin-Hero':atk&&e.n==='Aegislash'?'Aegislash-Blade':e.s.name),item:e.stone||'leppaberry',ability:e.ab,moves:e.dm.slice(0,4).length?e.dm.slice(0,4):['transform'],nature:'Serious',evs:atk?{hp:2,atk:32,spa:32,def:0,spd:0,spe:0}:{hp:24,def:10,spd:10,atk:0,spa:0,spe:0},ivs:{hp:31,atk:31,def:31,spa:31,spd:31,spe:31},level:50});
  const shard=+process.argv[2]||0, nsh=+process.argv[3]||1; const N=E.length; const t0=Date.now(); const res={};
  for(const e of E){ if(e.i%nsh!==shard) continue; const mat=e.dm.map(()=>new Float32Array(N));
    for(let c=0;c<N;c+=24){ const ch=E.slice(c,c+24); const b=new Battle({formatid:'gen9championsdoublescustomgame',seed:[1,2,3,4],strictChoices:false}); b.setPlayer('p1',{name:'a',team:[mk(e,1),mk(e,1)]}); b.setPlayer('p2',{name:'b',team:ch.map(x=>mk(x,0))}); 
      const s=b.sides[0].pokemon[0]; s.isActive=true; b.sides[0].active[0]=s; b.gameType='doubles';
      const isSun=e.ab==='drought'||e.ab==='megasol'; b.field.weather=WE[e.ab]||''; b.field.terrain=TE[e.ab]||''; if(b.field.weather) b.field.weatherState={id:b.field.weather,duration:5}; if(b.field.terrain) b.field.terrainState={id:b.field.terrain,duration:5};
      for(const t of b.sides[1].pokemon){ t.isActive=true; const j=ch[b.sides[1].pokemon.indexOf(t)]?+t.name.slice(1):-1; e.dm.forEach((m,k)=>{ const M=dex.moves.get(m); const sp=M.target==='allAdjacentFoes'||M.target==='allAdjacent'; const r=calc(b,s,t,m,sp); let f=FAC[m]||1; if((m==='solarbeam'||m==='solarblade')&&isSun) f=1; if(m==='electroshot'&&b.field.weather==='raindance') f=1; if(M.flags.recharge) f*=.5; f*=EF[e.n]||1; if(m==='lastrespects') f*=1.6; if(m==='ragefist') f*=1.6; if(m==='expandingforce') f*=.9; if(M.id==='suckerpunch') f*=1; mat[k][j]=r.d*r.a*f/t.maxhp; }); t.isActive=false; }
      b.destroy&&b.destroy(); }
    res[e.i]=mat.map(a=>Buffer.from(a.buffer).toString('base64')); }
  fs.writeFileSync(__dirname+'/table.'+shard+'.json',JSON.stringify(res)); console.log('shard',shard,(Date.now()-t0)/1000,'s'); }
module.exports={FAC,SKIP,WE,TE};
