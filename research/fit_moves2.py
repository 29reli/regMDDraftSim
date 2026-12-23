from teamfeat import *; import glob,pickle; from collections import Counter; from fit_moves_parse import parse
VO=json.load(open('vocab.json')); MOVES=set(VO['m']);ABS=set(VO['a']);ITS=set(VO['i']);CAT=VO['cat']
rows=list(parse(['simdata/l3_b2.txt','simdata/l3_b3.txt']+sorted(glob.glob('sim/out/L3*.txt')))); G=[(r,a,b) for r,a,b,_,_ in rows]; print('lookahead games',len(G)); X,Y=design(G); P,M=feats(G); Z=sparse.hstack([X,sparse.csr_matrix(P),sparse.csr_matrix(M)]).tocsr(); b0=np.load('final_sim.npz')['b0']; pr=np.zeros(Z.shape[1]); pr[:N]=b0[:N]; b,se=fit(Z,Y,pr,np.concatenate([np.full(N,25.),np.full(len(FN),4.),np.full(3,1.)])); np.savez('final_sim.npz',b0=b0,b3=b,s3=se); off=Z@b; print('auc in-sample',round(auc(Z,Y,b),4)); print('team',[(n,round(v,2),'t%.1f'%(v/s)) for n,v,s in sorted(zip(FN,b[N:],se[N:]),key=lambda x:-x[1])])
key={}; R=[];C=[];V=[];cnt=Counter()
def k(s): return key.setdefault(s,len(key))
def add(g,kk,v): R.append(g);C.append(k(kk));V.append(v);cnt[kk]+=1
for g,(_,oa,ob,xa,xb) in enumerate(rows):
    for team,xs,sg in ((oa,xa,1.),(ob,xb,-1.)):
        for i,x in zip(team,xs):
            q=x.rstrip('/').split('/')
            for j,t in enumerate(q):
                if '<' not in t: continue
                a,o=t.split('<')
                if a in MOVES and (o in MOVES or o==''):
                    add(g,('m',a),sg); 
                    if o: add(g,('m',o),-sg)
                    ctx=q[j+1] if j+1<len(q) and '<' not in q[j+1] else ''
                    if ctx not in('any',''): add(g,('mc',a,ctx),sg)
                    add(g,('mx',names[i],a),sg)
                elif a in ABS and o in ABS: add(g,('a',names[i],a,o),sg)
                elif a in ITS: 
                    add(g,('i',a),sg)
                    if o: add(g,('i',o),-sg)
XX=sparse.csr_matrix((V,(R,C)),shape=(len(rows),len(key))); lam=np.array([{'m':30,'mc':45,'mx':90,'a':18,'i':30}[kk[0]] for kk in key],float); mb,ms=fit(XX,Y,np.zeros(len(key)),lam,off=off); T={kk:(mb[j],ms[j],cnt[kk]) for kk,j in key.items()}
f=lambda L:[(x[0],round(float(x[1]),2),x[3]) for x in L]; mv=sorted(((kk[1],)+T[kk] for kk in T if kk[0]=='m'),key=lambda x:-x[1]); st=[x for x in mv if CAT[x[0]]=='Status']
print('STATUS best',f(st[:32])); print('STATUS worst',f(st[-14:])); print('CONTEXT',sorted([(kk[1],kk[2],round(float(T[kk][0]),2),T[kk][2]) for kk in T if kk[0]=='mc' and T[kk][2]>60],key=lambda x:-x[2])[:16]); it=sorted(((kk[1],)+T[kk] for kk in T if kk[0]=='i'),key=lambda x:-x[1]); print('ITEMS best',f(it[:14]),'worst',f(it[-8:]))
ab=sorted(((kk[1]+':'+kk[2]+'<'+kk[3],)+T[kk] for kk in T if kk[0]=='a'),key=lambda x:-x[1]); print('ABILITY better than usual',f([x for x in ab if x[3]>=60][:14]))
K=.5; O={}; sm=np.mean([x[1] for x in st]); 
for x in st: O[x[0]]={'all':round(float(np.clip(.10+K*(x[1]-sm)+(.09 if x[0]=='protect' else 0),0,.34)),3)}
for kk in T:
    if kk[0]=='mc' and kk[1] in O: O[kk[1]][kk[2]]=round(float(np.clip(O[kk[1]]['all']+K*T[kk][0],0,.38)),3)
    if kk[0]=='mx' and CAT.get(kk[2])=='Status' and abs(T[kk][0])>.03: O.setdefault('@'+kk[1],{})[kk[2]]=round(float(K*T[kk][0]),3)
    if kk[0]=='a': O.setdefault('#'+kk[1],{})[kk[2]]=round(float(T[kk][0]-.10*(1 if T[kk][2]<150 else .5)),3)
O['%items']={x[0]:round(float(np.clip(.05+K*x[1],0,.2)),3) for x in it}; O['%items']['~n']=0
json.dump(O,open('sim/movevals.json','w')); pickle.dump(T,open('movefit.pkl','wb')); print('protect',T.get(('m','protect')))
