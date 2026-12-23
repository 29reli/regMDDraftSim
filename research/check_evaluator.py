# Blending the simulation-fitted and pure damage matchups: which evaluator predicts 4,621 real draft-league games best? (player-disjoint folds, clustered errors)
import sys; sys.path.insert(0,'/tmp/ev')
from lib import *
A=np.fromfile('/tmp/ev/cur.f32',dtype=np.float32); B=np.fromfile('/tmp/ev/cap15.f32',dtype=np.float32); ((A+B)/2).astype(np.float32).tofile('/tmp/ev/mix.f32')
P=json.load(open('/tmp/ev/pop.json')); M=json.load(open('/home/claude/regmddraftsim/model.json'))['entries']; T1=[e['T'] for e in M]; P['t1']=T1; P['tm']=[(a+b)/2 for a,b in zip(P['t0'],T1)]; json.dump(P,open('/tmp/ev/pop.json','w'))
def per(z): l,b=loss(z); return np.logaddexp(0,b*z)-yD*b*z
e=Ev(); g_=lambda **o: e.z(**dict(dict(wp=0,wpop=1,wflex=0,wk=1,wteam=.28,mat='cur',bt=14,pop='t1'),**o)); now=g_(); first=g_(pop='t0')
def cmp(lab,z):
    out=[]
    for r in (now,first): d=per(r)-per(z); g=np.bincount(gid,d,NC); out.append(g.sum()/np.sqrt((g**2).sum()))
    s=stat(z); print(lab.ljust(34),'slope %.2f t=%.1f loss %.4f auc %.4f'%s,'| vs now t=%.1f vs first t=%.1f'%tuple(out))
cmp('now',now); cmp('first',first); cmp('mix ratings+matchups, bt5',g_(pop='tm',mat='mix',bt=5)); cmp('mix ratings only',g_(pop='tm')); cmp('mix matchups only',g_(mat='mix')); cmp('mix, bt5, matchup x1.5',g_(pop='tm',mat='mix',bt=5,wk=1.5)); cmp('mix, bt5, half team',g_(pop='tm',mat='mix',bt=5,wteam=.14))
# the same on M-D-era games only and on ladder previews
md=np.array([g[3]>=1796176800 for g in D]); 
for lab,z in (('now',now),('mix',g_(pop='tm',mat='mix',bt=5)),('first',first)): zz,y=z[md],yD[md]; o=np.argsort(zz); r=np.empty(len(zz)); r[o]=np.arange(1,len(zz)+1); n1=y.sum(); print('games during M-D',int(md.sum()),lab,'auc %.3f'%((r[y==1].sum()-n1*(n1+1)/2)/(n1*(len(y)-n1))))
