# Which parts of the ratings hold up in 4,621 real draft-league games? (standard errors clustered by pair of players)
import sys; sys.path.insert(0,'.')
from human import *
M=json.load(open('app/model.json')); E2=M['entries']; kb=np.array([e['kb'] for e in E2]); p=cost.astype(float); q=lambda v: np.asarray(XD@v).reshape(-1,1); F=VD[:,2:4]
w=np.zeros(N); n=np.zeros(N)
for g in D:
    for k in (0,1):
        for i in g[1+k]: n[i]+=1; w[i]+=(g[0]==1)==(k==0)
for a in ('Sableye','Grimmsnarl','Whimsicott','Klefki','Farigiraf','Sinistcha','Indeedee-Female','Liepard','Ariados','Oranguru','Incineroar','Clefable','Maushold','Pelipper','Politoed','Meowstic'): i=names.index(a); print(a.ljust(16),int(p[i]),'real draft-league record %d-%d = %.1f%%'%(w[i],n[i]-w[i],100*w[i]/max(1,n[i])),'| sim rank',(kb>kb[i]).sum()+1,'| leagues',rate[i]*20)
f=lambda k: np.array([1. if e['f'].get(k) else 0 for e in E2]); jobs=np.array([len(e['jobs']) for e in E2],float); ab=lambda s: np.array([1. if e['ab']==s else 0 for e in E2])
sets={'Prankster':ab('prankster'),'redirection':f('redir'),'Fake Out':f('fo'),'Tailwind':f('tw'),'Trick Room':f('trm'),'screens':f('screens'),'jobs':(jobs-jobs.mean())/jobs.std(),'low sim score':np.minimum(0,kb-kb.mean()),'sim score':kb,'bulky low offence':np.array([1. if max(e['bs'][1],e['bs'][3])<=95 else 0 for e in E2]),'flex':np.array([e['flex']/100-.5 for e in E2])}
def fitx(cols):
    X=np.hstack(cols); s=X.std(0); b,_=fit(sparse.csr_matrix(X/s),yD,np.zeros(X.shape[1]),3.); Xs=X/s; r=yD-1/(1+np.exp(-Xs@b)); H=np.linalg.inv(Xs.T@Xs*.25+3*np.eye(X.shape[1])); cl={}
    for i,g in enumerate(D): k=tuple(sorted(x.lower() for x in g[4])); cl[k]=cl.get(k,0)+Xs[i]*r[i]
    S=sum(np.outer(v,v) for v in cl.values()); return b/s,b/np.sqrt(np.diag(H@S@H))
for k,v in sets.items(): b,t=fitx([q(cost),q(pop),F,q(v)]); print('extra effect of',k.ljust(18),'%.3f'%b[-1],'t=%.1f'%t[-1],'| in points %.1f'%(b[-1]/.0153))
print('---- sim score deep dive'); t_=lambda c: ' '.join('%.3f(t=%.1f)'%(x,y) for x,y in zip(*fitx(c)))
print('alone',t_([q(kb)])); print('+price',t_([q(cost),q(kb)])); print('+price+pop',t_([q(cost),q(pop),q(kb)])); print('+price+matchup+team',t_([q(cost),F,q(kb)]))
print('without sim: unseen players',cvp(lin(np.hstack([q(cost),q(pop),F])),reps=12)); print('with fitted sim',cvp(lin(np.hstack([q(cost),q(pop),F,q(kb)])),reps=12))
def fixed(cols,wt): 
    z=np.hstack(cols)@np.array(wt); return z
T4=np.array([e['T'] for e in E2]); W=M['W']; Tn=T4-W['kbar']*(kb-kb.mean()); 
for lab,T in (('ratings now',T4),('ratings without general sim score',Tn)):
    b,t=fitx([q(T),F]); print(lab,'rating effect %.2f t=%.1f'%(b[0],t[0]),'unseen',cvp(lin(np.hstack([q(T),F])),reps=12))
mg=np.array([e['m'] for e in E2],bool); print('Megas only sim',t_([q(cost),q(pop),F,q(kb*mg),q(kb*~mg)]))
t0=np.array([g[3] for g in D]); med=np.median(t0)
print('kb vs mega',np.corrcoef(kb,mg)[0,1],'extra effect of being a Mega',t_([q(cost),q(pop),F,q(mg.astype(float))]),'| both',t_([q(cost),q(pop),F,q(mg.astype(float)),q(kb)]))
