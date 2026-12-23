# Hierarchical strength model. P(A wins) = sigmoid( sum s_i(A) - sum s_i(B) + features ). Ridge towards a prior mean, fitted by Newton/L-BFGS.
import json,re,numpy as np
from scipy import sparse
from scipy.optimize import minimize
from desc import nm
E=json.load(open('sim/entries.json')); names=[e['n'] for e in E]; idx={n:i for i,n in enumerate(names)}; cost=np.array([e['p'] for e in E],float); N=len(E)
def load_human(path,ladder=False):
    G=json.load(open(path)); out=[]
    for g in G:
        if g['w'] not in(1,2): continue
        T=[]
        for s in g['br']:
            t=[idx.get(nm(b[-1]) or '',-1) for b in s]; T.append(t)
        if min(len(T[0]),len(T[1]))<2 or -1 in T[0] or -1 in T[1]: continue
        # a base forme that never evolved but is a Mega-holder is counted as the base entry it showed
        out.append((1 if g['w']==1 else 0,T[0],T[1],g.get('t',0),g.get('r',0),tuple(g.get('p',('','')))))
    return out
def load_sim(paths):
    out=[]
    for p in paths:
        for l in open(p):
            f=l.split(' '); 
            if len(f)<4 or f[0] not in '01': continue
            out.append((int(f[0]),[int(x) for x in f[2].split('.')],[int(x) for x in f[3].split('.')],f[6].strip() if len(f)>6 else '',f[7].strip() if len(f)>7 else ''))
    return out
def design(G):
    r=[];c=[];v=[]
    for k,g in enumerate(G):
        for i in g[1]: r.append(k);c.append(i);v.append(1.)
        for i in g[2]: r.append(k);c.append(i);v.append(-1.)
    return sparse.csr_matrix((v,(r,c)),shape=(len(G),N)),np.array([g[0] for g in G],float)
def fit(X,y,prior,lam,w=None,off=None):
    w=np.ones(len(y)) if w is None else w; off=np.zeros(len(y)) if off is None else off
    lam=np.broadcast_to(lam,(X.shape[1],))
    def f(b):
        z=X@b+off; l=np.logaddexp(0,z)-y*z; d=b-prior; g=X.T@(w*(1/(1+np.exp(-z))-y))+lam*d; return (w*l).sum()+.5*(lam*d*d).sum(),g
    r=minimize(f,prior.copy(),jac=True,method='L-BFGS-B',options=dict(maxiter=400)); b=r.x; z=X@b+off; p=1/(1+np.exp(-z)); H=np.asarray((X.multiply(X)).T@(w*p*(1-p))).ravel()+lam; return b,1/np.sqrt(H)
def ll(X,y,b,off=0): z=X@b+off; return float(np.mean(np.logaddexp(0,z)-y*z))
def auc(X,y,b,off=0): z=X@b+off; o=np.argsort(z); r=np.empty(len(z)); r[o]=np.arange(1,len(z)+1); n1=y.sum(); return float((r[y==1].sum()-n1*(n1+1)/2)/(n1*(len(y)-n1)))
