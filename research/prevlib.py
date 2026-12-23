from fitlib import *
from collections import Counter,defaultdict
S=json.load(open('board2.json')); base_of={}; megas=defaultdict(list)
for e in S:
    n='Meganium-Mega' if e.get('fix') or (e['n']=='Meganium' and e['p']==12) else e['n']
    if '-Mega' in n:
        b=n.split('-Mega')[0]; b={'Floette':'Floette-Eternal'}.get(b,b); base_of[n]=b; megas[b].append(n)
def prev_games(path,ladder):
    G=json.load(open(path)); form=defaultdict(Counter); glob=defaultdict(Counter)
    for g in G:
        for k in (0,1):
            for b in g['br'][k]:
                bn=nm(b[0]); fn=nm(b[-1])
                if bn and fn and bn in megas:
                    glob[bn][fn]+=1
                    if not ladder: form[(g['p'][k].lower(),bn,g['t']//(86400*45))][fn]+=1
    dom={b:c.most_common(1)[0][0] for b,c in ((b,Counter({f:x for f,x in c.items() if f!=b})) for b,c in glob.items()) if c}
    megashare={b:1-c[b]/sum(c.values()) for b,c in glob.items()}
    out=[]
    for g in G:
        if g['w'] not in (1,2): continue
        T=[]
        for k in (0,1):
            seen={nm(b[0]):nm(b[-1]) for b in g['br'][k]}; t=[]
            for s in g['prev'][k]:
                n=nm(s.replace('-*',''))
                if n in megas:
                    if seen.get(n) in megas[n]: n=seen[n]
                    elif ladder:
                        if megashare.get(n,0)>.5 and n in dom: n=dom[n]
                    else:
                        c=form.get((g['p'][k].lower(),n,g['t']//(86400*45)))
                        m=[f for f in (c or {}) if f in megas[n]]
                        if m: n=max(m,key=lambda f:c[f])
                t.append(idx.get(n,-1) if n else -1)
            T.append(t)
        if -1 in T[0] or -1 in T[1] or len(T[0])!=6 or len(T[1])!=6: continue
        out.append((1 if g['w']==1 else 0,T[0],T[1],g.get('t',0),g.get('r',0),tuple(g.get('p',('','')))))
    return out
