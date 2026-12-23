from teamfeat import *; import itertools; from human import D,XD,yD,cvp,lin,wr,pop,early,nT,pa
z=np.load('final_sim.npz'); b3=z['b3']; Pz=np.load('pop.npz'); fm=Pz['fm']; f=Pz['f']; popMD=Pz['popMD']; popR=Pz['popR']
fw=(fm*3+f)/ (fm*3+f).sum(); C=[list(c) for c in itertools.combinations(range(6),4)]
KM=sum(m*Mx for m,Mx in zip(b3[-3:],MU))/4; kbar=4*(KM@fw); s=b3[:N]; tb=b3[N:N+len(FN)]; KS=KM-(kbar[:,None]-kbar[None,:])/4
simpow=s+kbar; from scipy.stats import spearmanr; print('sim power vs price',spearmanr(simpow,cost)[0],'vs tourney',spearmanr(simpow[nT>=100],wr[nT>=100])[0],'slope/pt',np.polyfit(cost,simpow,1)[0],'sd',simpow.std())
comp={'price':cost.astype(float),'pop':pop,'popR':popR,'popMD':popMD,'wr':wr,'s':s,'kbar':kbar}
def one(A,B):
    a4=[[A[i] for i in c] for c in C]; b4=[[B[i] for i in c] for c in C]; pfa=np.array([phi(x)@tb for x in a4]); pfb=np.array([phi(x)@tb for x in b4]); tot=.02*cost+simpow
    Ks=np.array([[KS[np.ix_(x,y)].sum() for y in b4] for x in a4]); Z=(np.array([tot[x].sum() for x in a4])+pfa)[:,None]-(np.array([tot[x].sum() for x in b4])+pfb)[None,:]+Ks
    p=np.full(15,1/15); q=p.copy()
    for _ in range(25): p2=np.exp(4*(Z@q-(Z@q).max())); p2/=p2.sum(); y=-(p@Z); q2=np.exp(4*(y-y.max())); q2/=q2.sum(); p=.7*p+.3*p2; q=.7*q+.3*q2
    wa=np.zeros(N); 
    for pr,x in zip(p,a4): wa[x]+=pr
    for pr,x in zip(q,b4): wa[x]-=pr
    return [wa@v for v in comp.values()]+[p@Ks@q,p@pfa-q@pfb]
F=np.array([one(g[1],g[2]) for g in D]); nmz=list(comp)+['matchup_specific','team']; np.save('calibF.npy',F)
def show(cols,t):
    X=F[:,cols]; b,_=fit(sparse.csr_matrix(X/X.std(0)),yD,np.zeros(len(cols)),3.); bb=b/X.std(0)
    r=yD-1/(1+np.exp(-X@bb)); Xs=X/X.std(0); H=np.linalg.inv((Xs*((1-r**2)*0+.25)[:,None]).T@Xs+3*np.eye(len(cols))); S=np.zeros((len(cols),)*2); cl={}
    for i,g in enumerate(D): cl.setdefault(tuple(sorted(g[4])),np.zeros(len(cols))); cl[tuple(sorted(g[4]))]+=Xs[i]*r[i]
    for v in cl.values(): S+=np.outer(v,v)
    se=np.sqrt(np.diag(H@S@H)); print(t,'cv',cvp(lin(X)),{nmz[c]:(round(bb[k],3),'t=%.1f'%(b[k]/se[k])) for k,c in enumerate(cols)})
i=nmz.index; show([i('price')],'price'); show([i('kbar')],'kbar'); show([i('s')],'s'); show([i('matchup_specific')],'mspec'); show([i('team')],'team'); show([i('price'),i('pop')],'price+pop'); show([i('price'),i('pop'),i('kbar'),i('s'),i('matchup_specific'),i('team'),i('wr')],'all'); show([i('price'),i('pop'),i('kbar'),i('matchup_specific'),i('team')],'final set'); show([i('pop'),i('popR'),i('popMD'),i('price')],'pops')
