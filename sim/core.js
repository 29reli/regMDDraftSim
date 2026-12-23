// Shared: entries, legal movepools, damage tables.
const path=require('path'); const PS=process.env.PS||require('path').join(__dirname,'../../ps');
const {Dex,Battle,TeamValidator,Teams}=require(PS+'/dist/sim');
const fs=require('fs');
const dex=Dex.mod('champions'); const FORMAT='gen9champions4v4doublesdraft';
const raw=JSON.parse(fs.readFileSync(path.join(__dirname,'entries.json')));
const items=dex.items.all().filter(i=>!i.isNonstandard);
const legalItem=new Set(items.map(i=>i.id));
const E=raw.map((e,idx)=>{ const s=dex.species.get(e.s); let base=s, stone=null;
  if(s.isMega){ base=dex.species.get(s.baseSpecies==='Floette'?'Floette-Eternal':(s.id==='meowsticmmega'?'Meowstic':(s.battleOnly||s.changesFrom||s.baseSpecies)));
    const st=items.find(i=>i.megaStone&&(typeof i.megaStone==='string'?i.megaStone===s.name:Object.values(i.megaStone).includes(s.name))); stone=st&&st.id; }
  const pool=[...dex.species.getMovePool(base.id)].map(m=>dex.moves.get(m)).filter(m=>m.exists&&!m.isNonstandard).map(m=>m.id);
  return {i:idx,n:e.n,p:e.p,s,base,stone,mega:!!s.isMega,num:s.num,pool,bs:s.baseStats,types:s.types}; });
module.exports={Dex,Battle,TeamValidator,Teams,dex,FORMAT,E,items,legalItem,PS};
if(require.main===module){ console.log(E.length, E.filter(e=>e.mega&&!e.stone).map(e=>e.n), E.map(e=>e.pool.length).sort((a,b)=>a-b).slice(0,8));
 for(const n of ['Rillaboom','Raichu-Mega-Y','Ditto','Tatsugiri-Mega','Meowstic-Mega','Regigigas']){const e=E.find(x=>x.n===n); console.log(n,e.s.name,e.base.name,e.stone,JSON.stringify(e.s.abilities),e.pool.length,e.pool.slice(0,60).join(' '));}
 console.log(items.filter(i=>!i.megaStone).map(i=>i.id).join(' ')); }
