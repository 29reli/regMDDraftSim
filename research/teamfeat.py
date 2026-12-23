from fitlib import *
TR=json.load(open('sim/traits.json')); BEST=np.fromfile('sim/best.f32',dtype=np.float32).reshape(N,N)
satv=lambda d: np.minimum(1,d)*.75+(d>=1)*.25+((d>=.5)&(d<1))*.05
O=satv(BEST); SPE=np.array([t['spe'] for t in TR],float); FAST=(np.sign(SPE[:,None]-SPE[None,:])+1)/2
G1=O-O.T                                  # damage race
G2=(FAST-.5)*np.minimum(1,(O+O.T))         # who moves first when damage matters
KO=((BEST>=1)&(FAST>.5)).astype(float); G3=KO-KO.T
MU=[G1,G2,G3]; MUN=['dmgrace','speed','fastKO']
g=lambda k: np.array([t[k] for t in TR])
fo,tw,trm,redir,intim,mega,pbl,ef,veil,prank,setup,icy,sleep,wg,twv,scr,phys,prio,gg=[g(k).astype(float) for k in ('fo','tw','trm','redir','intim','mega','pblock','ef','veil','prank','setup','icy','sleep','wg','twave','screens','phys','prio','gg')]
wea=g('wea'); terr=g('terr'); num=g('num'); typ=[set(t['types']) for t in TR]; wuse=[set(t['wuse']) for t in TR]; bulk=g('bulk').astype(float)
iD,iT=idx['Dondozo'],idx['Tatsugiri']
FN=['fakeout1','fakeout2','tailwind','prankTW','trickroom','TR+slow','redirect','redirect+setup','intimidate','weather+abuser','weather_orphan','weather_clash','psyterrain+EF','psyterrain+prio','commander','nomega','twomega','typeoverlap','allphys','allspec','pblock','veil','avgspeed','speedspread','bulk','icy','screens','grassy+glide','sleep','wideguard']
def phi(t):
    t=list(t); s=SPE[t]; W=[w for w in wea[t] if w]; f=np.zeros(len(FN)); nf=fo[t].sum(); f[0]=nf>=1; f[1]=nf>=2; f[2]=tw[t].any(); f[3]=(tw[t]*prank[t]).any(); f[4]=trm[t].any(); slow=(s<=65).sum(); f[5]=trm[t].any()*(slow>=2)*slow/4; f[6]=redir[t].any(); f[7]=redir[t].any()*(setup[t].sum()>0); f[8]=intim[t].any()
    ab=0
    for i in t:
        u=wuse[i]; 
        if u:
            if any(w in u for w in W): ab+=1
            else: f[10]+=1
    f[9]=ab; f[11]=len(set(W))>1
    pt='psychic' in terr[t]; f[12]=pt*ef[t].sum(); f[13]=pt*prio[t].sum(); f[14]=(iD in t and iT in t); m=mega[t].sum(); f[15]=m==0; f[16]=m>=2
    f[17]=sum(len(typ[a]&typ[b]) for k,a in enumerate(t) for b in t[k+1:]); p=phys[t].sum(); f[18]=p==len(t); f[19]=p==0; f[20]=pbl[t].any(); f[21]=veil[t].any(); f[22]=(s.mean()-80)/30; f[23]=s.std()/30; f[24]=bulk[t].mean(); f[25]=icy[t].any(); f[26]=(scr[t]*prank[t]).any(); f[27]=('grassy' in terr[t])*gg[t].sum(); f[28]=sleep[t].any(); f[29]=wg[t].any(); return f
def feats(G):
    P=np.array([phi(g[1])-phi(g[2]) for g in G]); M=np.array([[Mx[np.ix_(g[1],g[2])].sum()/16*4 for Mx in MU] for g in G]); return P,M
