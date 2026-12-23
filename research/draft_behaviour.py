# How the simulated coaches draft, learned only from real leagues. Usage: draft_behaviour.py OUT.json [half SEED | no-mb]
#   A  20 Reg M-C leagues of 8 coaches, with pick order (Smogon VGC Draft IV)
#   B  11 Reg M-B leagues of 8 coaches, with pick order (Reg M-B Draft Kickoff)
#   C  teams of 336 coaches seen in draft-league replays during Reg M-D. Only 38 owned Pokemon are new in M-D, so most of these leagues drafted before it:
#      C is used as one more sample of demand for older Pokemon and says nothing about the newcomers.
import json,sys,numpy as np
from board_mc import load
M=json.load(open('app/model.json')); E=M['entries']; N=len(E); n=[e['n'] for e in E]; ix={a:i for i,a in enumerate(n)}
# nw: new in M-D, or not on those leagues' boards
p=np.array([e['p'] for e in E],float); nw=np.array([bool(e['nw'] or e.get('nl')) for e in E]); o=~nw; A=json.load(open('drafts_mc.json')); B=json.load(open('drafts_mb.json')); own=np.array(json.load(open('owners_replays.json')))*336
MB,_=load('b'); lb=np.array([a in MB or a.startswith('Tauros-Paldea') for a in n]); mode=sys.argv[2] if len(sys.argv)>2 else ''; LA,wB,useC=20,.5,True
if mode=='half': q=np.random.default_rng(int(sys.argv[3])).permutation(160); json.dump([A[i] for i in q[80:]],open(sys.argv[1]+'.test','w')); A=[A[i] for i in q[:80]]; LA=10; useC=False
if mode=='no-mb': wB=0.; useC=False
def counts(ros):
    c=np.zeros((N,10))
    for r in ros:
        for k,a in enumerate(r[:10]): c[ix[a],k]+=1
    return c
cA,cB=counts(A),counts(B)*lb[:,None]; rA,rB=cA.sum(1)/LA,cB.sum(1)/11; ker=lambda q,s: np.exp(-.5*((p[o]-min(q,20))/s)**2)
usual=np.array([(ker(q,.8)*rA[o]).sum()/ker(q,.8).sum() for q in p])                       # draft rate of a typical Pokemon at this price
kp=np.array([(ker(q,1.5)*own[o]).sum()/max(1e-9,(ker(q,1.5)*rA[o]).sum()) for q in p]); rC=np.minimum(1.15,own/kp)     # C as a league draft rate
w3=LA+11*wB*lb+3; r0=(LA*rA+11*wB*rB*lb+3*usual)/w3; wC=np.maximum(0,1-r0)*kp*.9*useC; rate=(r0*w3+wC*rC)/(w3+wC)
# newcomers: usual rate for the price, moved by tournament usage as far as usage moved everything else
use=np.array([sum(e['wrc']) if e['wrc'] else 0 for e in E]); x=np.log(use+30); X=np.c_[np.ones(N),p,p*p]; rx=x-X@np.linalg.lstsq(X[o],x[o],rcond=None)[0]; lg=lambda v:np.log(np.clip(v,.02,.98)/(1-np.clip(v,.02,.98))); s=o&(p>=6)
y=lg(rate)-lg(usual); beta=(rx[s]*y[s]).sum()/(rx[s]**2).sum(); rate=np.clip(np.where(nw,1/(1+np.exp(-(lg(usual)+beta*np.clip(rx,-2,2)))),rate),.004,.985)
# popularity in the ratings is 'drafted more often than its price suggests'. The newcomers were in that average with a draft rate of 0, which set the bar too low
# for everyone else at their prices, so they get the same head start (gap) before their own usage counts
RA=counts(json.load(open('drafts_mc.json'))).sum(1)/20; gap=np.polyval(np.polyfit(p[o],RA[o],3),p)-np.polyval(np.polyfit(p,RA,3),p); pl=RA-np.polyval(np.polyfit(p[o],RA[o],3),p)
pop=np.array([e['pop'] for e in E]); pop=np.where(nw,np.polyfit(rx[s],pl[s],1)[0]*np.clip(rx,-2,2)+gap,pop)
# when it goes, given that it is drafted: its own real rounds, shrunk towards others at its price
c=cA+wB*cB; base=np.array([(ker(q,.8)[:,None]*c[o]).sum(0) for q in p]); base/=base.sum(1,keepdims=True); share=(c+3*base)/(c.sum(1,keepdims=True)+3)
bp=np.array([(ker(max(q,1),.8)[:,None]*c[o]).sum(0)/ker(max(q,1),.8).sum()/LA for q in range(26)])
json.dump(dict(rate=rate.tolist(),share=share.tolist(),byprice=np.maximum(bp,1e-4).tolist(),pop=pop.tolist()),open(sys.argv[1],'w'))
if not mode: print('usage moves demand by %.2f'%beta,'| owners of newcomers',int(own[nw].sum()),'expected at usual rates',int((kp*usual)[nw].sum())); [print(a.ljust(16),int(p[ix[a]]),'M-C %.2f M-B %.2f replays %.2f -> %.2f'%(rA[ix[a]],rB[ix[a]],rC[ix[a]],rate[ix[a]])) for a in ('Salamence-Mega','Sableye','Basculegion-Female','Milotic','Tyranitar','Gholdengo','Pawmot','Heatran','Regidrago')]
