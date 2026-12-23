// Damage estimation through the real Showdown engine (average roll, no crit, no side effects).
const {Dex,Battle,dex,FORMAT}=require('./core.js');
const {Pokemon}=require(require('./core.js').PS+'/dist/sim/pokemon');
const origEat=Pokemon.prototype.eatItem, origUse=Pokemon.prototype.useItem;
let CALC=false;
Pokemon.prototype.eatItem=function(...a){return CALC?false:origEat.apply(this,a);};
Pokemon.prototype.useItem=function(...a){return CALC?false:origUse.apply(this,a);};
// While estimating, nothing may mutate the battle.
for(const k of ['formeChange','setStatus','addVolatile','removeVolatile','setType','setAbility','clearItem','setItem','takeItem','transformInto','cureStatus','faint','heal','damage','boostBy','clearBoosts','setBoost','trySetStatus','deductPP','addType','disableMove','forceSwitchFlag']){ const o=Pokemon.prototype[k]; if(typeof o==='function') Pokemon.prototype[k]=function(...a){ return CALC?false:o.apply(this,a); }; }
for(const k of ['boost','damage','spreadDamage','heal','directDamage','faint']){ const o=Battle.prototype[k]; if(typeof o==='function') Battle.prototype[k]=function(...a){ return CALC?false:o.apply(this,a); }; }
const IMM={voltabsorb:'Electric',lightningrod:'Electric',motordrive:'Electric',waterabsorb:'Water',stormdrain:'Water',dryskin:'Water',flashfire:'Fire',wellbakedbody:'Fire',sapsipper:'Grass',eartheater:'Ground'};
const PRIOBLOCK=new Set(['queenlymajesty','dazzling','armortail']);
const MB=new Set(['moldbreaker','teravolt','turboblaze']);
const trunc=Math.trunc;
// The Champions mod installs some methods per instance, which bypass the prototype wrappers above: wrap those too, once per Pokemon.
const WR=['formeChange','setStatus','addVolatile','removeVolatile','setType','setAbility','clearItem','setItem','takeItem','transformInto','cureStatus','faint','heal','damage','boostBy','clearBoosts','setBoost','trySetStatus','deductPP','addType','eatItem','useItem'];
const sealed=new WeakSet(); function seal(p){ if(sealed.has(p)) return; sealed.add(p); for(const k of WR) if(Object.prototype.hasOwnProperty.call(p,k)&&typeof p[k]==='function'){ const o=p[k]; p[k]=function(...a){ return CALC?false:o.apply(this,a); }; } }
function prep(battle,src,tgt,id){ const mv=battle.dex.getActiveMove(id); mv.willCrit=mv.willCrit||false; battle.activePokemon=src; battle.activeMove=mv; battle.activeTarget=tgt; 
  battle.singleEvent('ModifyType',mv,null,src,tgt,mv,mv); battle.singleEvent('ModifyMove',mv,null,src,tgt,mv,mv);
  battle.runEvent('ModifyType',src,tgt,mv,mv); battle.runEvent('ModifyMove',src,tgt,mv,mv); return mv; }
// returns {d: avg damage in HP if it hits, a: accuracy 0..1, pr: priority, type}
function calc(battle,src,tgt,id,spread){
  const base=battle.dex.moves.get(id); if(base.category==='Status') return {d:0,a:1,pr:base.priority};
  const sr=battle.randomizer, rc=battle.randomChance, rn=battle.random, sup=battle.add, dbg=battle.debug;
  seal(src); seal(tgt);
  if(tgt.volatiles['commanding']||src.volatiles['commanding']) return {d:0,a:1,pr:base.priority};
  let undo=null; if(src.species.id==='aegislash'&&src.ability==='stancechange'&&!src.transformed){ const o=src.storedStats; undo=()=>{src.storedStats=o;}; const bs=battle.dex.species.get('aegislashblade').baseStats; const n=Object.assign({},o); for(const k of ['atk','spa']) n[k]=battle.actions&&battle.statModify?battle.statModify(bs,src.set,k):o[k]*2; src.storedStats=n; }
  const PR=battle.prng; battle.prng={random:()=>0,randomChance:()=>false,sample:x=>x[0],shuffle:()=>{},getSeed:()=>PR.getSeed(),startingSeed:PR.startingSeed};
  const QW=battle.queue.willMove; const TRm=!!battle.field.pseudoWeather['trickroom']; const first=(src.speed>=tgt.speed)!==TRm; battle.queue.willMove=()=>first?{choice:'move'}:null;
  CALC=true; battle.randomizer=b=>trunc(trunc(b*92)/100); battle.randomChance=()=>false; battle.random=()=>0; battle.sample=x=>x[0]; battle.add=()=>{}; battle.debug=()=>{};
  let out={d:0,a:1,pr:base.priority}; const am=battle.activeMove, ap=battle.activePokemon, at=battle.activeTarget, ev=battle.event, evd=battle.eventDepth;
  try{
    const mv=prep(battle,src,tgt,id); let pr=base.priority; if(mv.priority!==undefined) pr=mv.priority; const p1=battle.singleEvent('ModifyPriority',mv,null,src,tgt,null,pr); if(typeof p1==='number') pr=p1; const p2=battle.runEvent('ModifyPriority',src,tgt,mv,pr); if(typeof p2==='number') pr=p2; out.pr=pr; out.type=mv.type;
    const mold=MB.has(src.ability)||mv.ignoreAbility; const ab=mold?'':tgt.ability;
    let imm=false; if(IMM[ab]===mv.type) imm=true; if(ab==='soundproof'&&mv.flags.sound) imm=true; if(ab==='bulletproof'&&mv.flags.bullet) imm=true; if(ab==='windrider'&&mv.flags.wind) imm=true; if(ab==='telepathy'&&tgt.side===src.side) imm=true; if(ab==='wonderguard'&&battle.dex.getEffectiveness(mv.type,tgt)<=0) imm=true;
    const grounded=tgt.isGrounded&&tgt.isGrounded();
    if(!imm&&pr>0&&!mv.flags.futuremove){ if(battle.field.terrain==='psychicterrain'&&grounded) imm=true; if(!mold&&tgt.side&&tgt.side.active.some(x=>x&&!x.fainted&&PRIOBLOCK.has(x.ability))) imm=true; if(src.ability==='prankster'&&base.category==='Status'&&tgt.hasType('Dark')) imm=true; }
    if(!imm&&!tgt.runImmunity(mv.type==='Ground'&&mv.id==='thousandarrows'?'???':mv,false)&&!(mv.ignoreImmunity===true||(mv.ignoreImmunity&&mv.ignoreImmunity[mv.type]))) imm=true;
    if(!imm){
      if(mv.ohko) out={d:0,a:.3,pr,type:mv.type}; else {
      mv.spreadHit=!!spread; let hits=1, tot=0; if(mv.id==='poltergeist'&&!tgt.item) imm=true; if(mv.id==='steelroller'&&!battle.field.terrain) imm=true;
      if(mv.multihit){ const mh=mv.multihit; hits=Array.isArray(mh)?(src.ability==='skilllink'?mh[1]:(src.item==='loadeddice'?4.5:3.1)):mh; if(mv.id==='populationbomb') hits=src.item==='widelens'?9.5:5.9; if(mv.smartTarget&&tgt.side.active.filter(x=>x&&!x.fainted&&x.isActive).length>1) hits=1; }
      if(mv.id==='tripleaxel'||mv.id==='triplekick'){ for(let h=1;h<=3;h++){ const m2=prep(battle,src,tgt,id); m2.hit=h; m2.spreadHit=false; const d=battle.actions.getDamage(src,tgt,m2,true); if(typeof d==='number') tot+=d; } }
      else { mv.hit=1; const d=battle.actions.getDamage(src,tgt,mv,true); if(typeof d==='number') tot=d*hits; }
      if((src.ability==='protean'||src.ability==='libero')&&!src.abilityState.protean&&!src.abilityState.libero&&!src.hasType(mv.type)&&mv.type!=='???') tot*=1.5; if(mv.id==='electroshot'||mv.id==='meteorbeam') tot*=src.boosts.spa>=6?1:(src.boosts.spa>=0?(3+src.boosts.spa)/(2+src.boosts.spa):1.4); if(mv.id==='ficklebeam') tot*=1.3; if(imm) tot=0;
      if(mv.multihitType==='parentalbond'||src.ability==='parentalbond'&&!mv.multihit&&!spread) tot*=1.25;
      let acc=mv.accuracy===true||mv.id==='populationbomb'?100:mv.accuracy; if(src.ability==='noguard'||tgt.ability==='noguard') acc=100; else if(acc<100||true){ if(mv.accuracy!==true){ const w=battle.field.effectiveWeather(); if((mv.id==='thunder'||mv.id==='hurricane')&&(w==='raindance')) acc=100; if((mv.id==='thunder'||mv.id==='hurricane')&&w==='sunnyday') acc=50; if(mv.id==='blizzard'&&(w==='snowscape'||w==='hail')) acc=100; if(src.item==='widelens') acc=Math.min(100,acc*1.1); if(src.ability==='compoundeyes') acc=Math.min(100,acc*1.3); if(src.ability==='hustle'&&mv.category==='Physical') acc*=.8; const bo=(src.boosts.accuracy||0)-(tgt.boosts.evasion||0); if(bo) acc=Math.min(100,acc*(bo>0?(3+bo)/3:3/(3-bo))); } }
      if(tot>0){ const multi=!!mv.multihit; if(ab==='disguise'&&tgt.species.id==='mimikyu') tot=tgt.maxhp/8*(1)+(multi?tot*(1-1/hits):0);
        else if(tgt.volatiles['substitute']&&!mv.flags.sound&&!mv.infiltrates&&src.ability!=='infiltrator'&&src!==tgt) tot=Math.min(tot,tgt.maxhp*.12)*(multi?1.5:.6);
        else if(!multi&&tgt.hp===tgt.maxhp&&tot>=tgt.hp&&((tgt.item==='focussash'&&!tgt.ignoringItem())||ab==='sturdy')) tot=tgt.hp-1; }
      out={d:tot,a:Math.min(1,acc/100),pr,type:mv.type,spr:mv.target==='allAdjacentFoes'||mv.target==='allAdjacent'}; } }
  }catch(e){ if(process.env.DBG) console.error('calc',id,src.name,tgt.name,e.message); out.d=0; }
  if(undo) undo(); CALC=false; battle.queue.willMove=QW; delete battle.queue.willMove; battle.prng=PR; battle.randomizer=sr; battle.randomChance=rc; battle.random=rn; battle.add=sup; battle.debug=dbg; delete battle.randomizer; delete battle.randomChance; delete battle.random; delete battle.sample; delete battle.add; delete battle.debug;
  battle.activeMove=am; battle.activePokemon=ap; battle.activeTarget=at; battle.event=ev; battle.eventDepth=evd;
  return out; }
module.exports={calc};
