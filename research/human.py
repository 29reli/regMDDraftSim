from teamfeat import *; import csv,io
PRV=json.load(open('prev.json')); D=PRV['draft']; L=PRV['ladder']; z=np.load('valD.npz'); VD=z['VD3']
P=json.load(open('pika.json')); wr=np.zeros(N); nT=np.zeros(N)
for i,e in enumerate(E):
    d=P.get(e['s'].replace('Meowstic-M-Mega','Meowstic-Mega'),{}).get('championstournaments')
    if d and d['rec'] and d['rec']!='N/A': q=list(map(int,d['rec'].split('-'))); n=q[0]+q[1]; nT[i]=n; p=(q[0]+150)/(n+300); wr[i]=np.log(p/(1-p))
# pick-order signal: drafted earlier than its price suggests, from 160 real M-C drafts
adp=json.load(open('adp_mc.json')); rate=np.array([len(adp.get(n,[]))/20 for n in names]); rnd=np.array([np.mean(adp[n]) if n in adp else np.nan for n in names]); has=~np.isnan(rnd)
early=np.zeros(N); c=np.polyfit(cost[has],rnd[has],3); early[has]=-(rnd[has]-np.polyval(c,cost[has]))*rate[has]/2; pop=rate-np.polyval(np.polyfit(cost,rate,3),cost)
XD,yD=design(D); XL,yL=design(L)
bl,_=fit(XL,yL,np.zeros(N),60.)      # ladder strengths
# player-disjoint folds
pl={}; pa=np.array([[pl.setdefault(p.lower(),len(pl)) for p in g[4]] for g in D]); rng=np.random.default_rng(5); 
def cvp(make,reps=4):
    r=[]
    for s in range(reps):
        side=np.random.default_rng(s).integers(0,3,len(pl)); a=side[pa[:,0]]; b=side[pa[:,1]]
        for k in range(3):
            te=(a==k)&(b==k); tr=(a!=k)&(b!=k); zt,zz=make(tr,te); r.append((ll2(yD[te],zz),auc2(yD[te],zz),te.sum()))
    r=np.array(r); w=r[:,2]/r[:,2].sum(); return round((r[:,0]*w).sum(),4),round((r[:,1]*w).sum(),4)
ll2=lambda y,z: np.mean(np.logaddexp(0,z)-y*z)
def auc2(y,z): o=np.argsort(z); r=np.empty(len(z)); r[o]=np.arange(1,len(z)+1); n1=y.sum(); return (r[y==1].sum()-n1*(n1+1)/2)/(n1*(len(y)-n1))
def lin(F):
    F=F/F.std(0)
    def mk(tr,te): b,_=fit(sparse.csr_matrix(F[tr]),yD[tr],np.zeros(F.shape[1]),5.); return b,F[te]@b
    return mk
def mons(prior,lam):
    def mk(tr,te): b,_=fit(XD[tr],yD[tr],prior,lam); return b,XD[te]@b
    return mk
if __name__=='__main__':
    q=lambda v: np.asarray(XD@v).reshape(-1,1); print('games',len(D),'players',len(pl),'test ll baseline .6931')
    for nme,F in (('price',q(cost)),('tourney',q(wr)),('ladder',q(bl)),('popularity',q(pop)),('early pick',q(early)),('matchup',VD[:,2:3]),('team',VD[:,3:4])): print(nme,cvp(lin(F)))
    print('all human',cvp(lin(np.hstack([q(cost),q(wr),q(bl),q(pop),q(early)])))); print('human+matchup+team',cvp(lin(np.hstack([q(cost),q(wr),q(bl),q(pop),q(early),VD[:,2:4]]))))
    for lam in (30,100,300,1000): print('per-mon ridge, zero prior',lam,cvp(mons(np.zeros(N),lam))); 
    F=np.hstack([q(cost),q(wr),q(bl),q(pop),q(early),VD[:,2:4]]); s=F.std(0); b,se=fit(sparse.csr_matrix(F/s),yD,np.zeros(F.shape[1]),5.); print('coef',dict(zip(['price','tourney','ladder','pop','early','matchup','team'],zip(np.round(b,3),np.round(se,3))))); print('per price point, per previewed mon (logit):',b[0]/s[0])
