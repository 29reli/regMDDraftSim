from teamfeat import *; import sys
from fit_moves_parse import parse
def load(ps): return [(r,a,b) for r,a,b,_,_ in parse(ps)]
def run(G,tag,show=True,prior=None,lam=15):
    X,y=design(G); P,M=feats(G); Z=sparse.hstack([X,sparse.csr_matrix(P),sparse.csr_matrix(M)]).tocsr(); pr=np.zeros(Z.shape[1]); pr[:N]=(cost-6)*.02 if prior is None else prior; L=np.concatenate([np.full(N,lam),np.full(len(FN),4.),np.full(len(MU),1.)]); rng=np.random.default_rng(1); f=rng.integers(0,5,len(y)); r=[]
    for nme,cols in (('mons',slice(0,N)),('mons+matchup',np.r_[0:N,N+len(FN):Z.shape[1]]),('all',slice(0,Z.shape[1]))):
        l=a=0
        for k in range(5):
            tr=f!=k; b,_=fit(Z[tr][:,cols],y[tr],pr[cols],L[cols]); l+=ll(Z[~tr][:,cols],y[~tr],b)/5; a+=auc(Z[~tr][:,cols],y[~tr],b)/5
        r.append((nme,round(l,4),round(a,4)))
    b,se=fit(Z,y,pr,L)
    if show: print(tag,len(G),r); print('  matchup',[(n,round(v,2),round(s,2)) for n,v,s in zip(MUN,b[-3:],se[-3:])]); print('  team',sorted([(n,round(v,2),round(s,2),int((P[:,i]!=0).sum())) for i,(n,v,s) in enumerate(zip(FN,b[N:N+len(FN)],se[N:N+len(FN)]))],key=lambda x:-x[1]))
    return b,se
if __name__=='__main__':
    G0=load(['simdata/m0_b1.txt','sim/out/L0.txt']); G3=load(['sim/out/L3.txt']); b0,s0=run(G0,'FAST'); b3,s3=run(G3,'LOOKAHEAD',prior=b0[:N],lam=25)
    # systematic role bias: does the stronger AI like supports more?
    d=b3[:N]-b0[:N]; import itertools
    for nme,v in (('fakeout',fo),('redirect',redir),('tailwind',tw),('trickroom',trm),('intimidate',intim),('weather',(wea!='').astype(float)),('terrain',(terr!='').astype(float)),('prankster',prank),('slow',(SPE<=65).astype(float)),('fast',(SPE>=100).astype(float)),('mega',mega),('bulky',(bulk>1.6).astype(float))): print('  lookahead - fast for',nme,round(d[v>0].mean()-d[v==0].mean(),3))
