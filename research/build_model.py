# Assemble the compact model file used by the draft engine (browser + node).
from teamfeat import *; import base64
from human import wr,pop,early,nT; from board_mc import load as bl
z=np.load('final_sim.npz'); b3=z['b3']; Pz=np.load('pop.npz'); fm=Pz['fm']; f=Pz['f']; cm=np.load('community.npy'); fw=(fm*3+f)/(fm*3+f).sum()
KM=sum(m*Mx for m,Mx in zip(b3[-3:],MU))/4; kbar=4*(KM@fw); KS=KM-(kbar[:,None]-kbar[None,:])/4; tb=b3[N:N+len(FN)]
MC,_=bl('c'); newmd=np.array([n not in MC and not n.startswith('Tauros-Paldea') for n in names])
# popularity: M-C drafts where available; for M-D newcomers use shrunken M-D draft-league frequency
exp=np.polyval(np.polyfit(cost,fm,3),cost); pmd=np.clip((fm-exp)/np.maximum(exp,.02),-1,1.5)*.12; popu=np.where(newmd,pmd,pop)
W=dict(price=.012,pop=.25,kbar=.07,wr=.15,ks=.47,team=.28)
wrs=np.where(nT>=60,wr,0.); T=W['price']*(cost-8)+W['pop']*popu+W['kbar']*(kbar-kbar.mean())+W['wr']*wrs
K=KS*W['ks']; q=np.abs(K).max()/127; Ki=np.round(K/q).astype(np.int8); TW=tb*W['team']
TW=dict(zip(FN,[float(round(x,4)) for x in TW]))
pk=json.load(open('pika.json')); 
def tour(e):
    d=pk.get(e['s'].replace('Meowstic-M-Mega','Meowstic-Mega'),{}).get('championstournaments') or {}; r=d.get('rec'); return [int(x) for x in r.split('-')[:2]] if r and r!='N/A' else None
ent=[]
for i,(e,t) in enumerate(zip(E,TR)):
    ent.append(dict(n=e['n'],p=e['p'],c=int(round(cm[i])),num=t['num'],ty=t['types'],bs=[t['bs'][k] for k in('hp','atk','def','spa','spd','spe')],m=t['mega'],ab=t['ab'],T=round(float(T[i]),4),pop=round(float(popu[i]),3),kb=round(float(kbar[i]),3),wrc=tour(e),md=round(float(fm[i]),3),nw=int(newmd[i]),
     f={k:t[k] for k in('fo','redir','tw','trm','icy','intim','prank','pblock','ef','gg','setup','wg','hh','wisp','twave','sleep','veil','screens','prio','phys') if t[k]},wea=t['wea'],terr=t['terr'],wu=t['wuse'],bulk=t['bulk']))
json.dump(dict(entries=ent,ks=base64.b64encode(Ki.tobytes()).decode(),q=float(q),tw=TW,W=W,games=dict(fast=58272,look=22592,draft=len(json.load(open('prev.json'))['draft']))),open('app/model.json','w'),separators=(',',':'))
o=np.argsort(-T); print('q',q,'T sd',T.std(),'K sd',K.std()); print('POWER',[(names[i],int(cost[i]),round(T[i],2)) for i in o[:30]]); r=T-W['price']*(cost-8); o=np.argsort(-r); print('BARGAINS',[(names[i],int(cost[i]),round(r[i],2)) for i in o[:40]]); print('AVOID',[(names[i],int(cost[i]),round(r[i],2)) for i in o[-25:]])
print('megas in M-D drafts',sorted([(names[i],int(cost[i]),round(fm[i],3),round(exp[i],3)) for i in range(N) if mega[i] and cost[i]>=12],key=lambda x:-x[2])[:24])
# --- flexibility ("prep-breaker"): how many genuinely different useful jobs the full movepool allows
VM=json.load(open('movecat.json')); JOB=dict(tailwind='tailwind',trickroom='trick room',icywind='speed drop',electroweb='speed drop',thunderwave='paralysis',nuzzle='paralysis',glare='paralysis',stunspore='paralysis',willowisp='burn',followme='redirection',ragepowder='redirection',fakeout='Fake Out',helpinghand='Helping Hand',coaching='ally boost',decorate='ally boost',raindance='weather change',sunnyday='weather change',sandstorm='weather change',snowscape='weather change',grassyterrain='terrain change',electricterrain='terrain change',psychicterrain='terrain change',mistyterrain='terrain change',reflect='screens',lightscreen='screens',auroraveil='screens',taunt='Taunt',encore='Encore',disable='Disable',trick='item swap',switcheroo='item swap',wideguard='Wide Guard',quickguard='Quick Guard',swordsdance='setup',dragondance='setup',nastyplot='setup',calmmind='setup',quiverdance='setup',bulkup='setup',shellsmash='setup',sleeppowder='sleep',hypnosis='sleep',yawn='sleep',sing='sleep',uturn='pivoting',voltswitch='pivoting',flipturn='pivoting',partingshot='pivoting',teleport='pivoting',chillyreception='pivoting',snarl='damage drop',charm='damage drop',featherdance='damage drop',eerieimpulse='damage drop',perishsong='Perish Song',imprison='Imprison',healpulse='ally healing',lifedew='ally healing',pollenpuff='ally healing',recover='recovery',roost='recovery',slackoff='recovery',synthesis='recovery',moonlight='recovery',strengthsap='recovery',skillswap='ability change',gastroacid='ability change',worryseed='ability change',haze='boost reset',clearsmog='boost reset',destinybond='Destiny Bond',suckerpunch='priority',extremespeed='priority',aquajet='priority',bulletpunch='priority',iceshard='priority',machpunch='priority',shadowsneak='priority',firstimpression='priority',quickattack='priority',feint='Protect breaking')
mo=json.load(open('app/model.json')); jobs=[];cov=[]
for e in mo['entries']:
    pool=VM['pool'][e['n']]; j=sorted({JOB[m] for m in pool if m in JOB}); c={VM['mv'][m][1] for m in pool if VM['mv'][m][0]!='Status' and VM['mv'][m][2]>=65}; jobs.append(len(j)); cov.append(len(c)); e['jobs']=j; e['cov']=len(c)
sc=np.array(jobs)/np.std(jobs)+.7*np.array(cov)/np.std(cov); rk=sc.argsort().argsort()/(N-1)
for e,x in zip(mo['entries'],rk): e['flex']=int(round(100*x)); e['T']=round(e['T']+.02*(x-.5),4)
json.dump(mo,open('app/model.json','w'),separators=(',',':')); print('flex top',[mo['entries'][i]['n'] for i in np.argsort(-sc)[:15]],'Froslass-Mega',mo['entries'][idx['Froslass-Mega']]['flex'])
