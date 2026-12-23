import json,csv,re,numpy as np
from collections import Counter,defaultdict
exec(open('desc.py').read().split("if __name__")[0]) if False else None
E=json.load(open('sim/entries.json')); mine={e['n']:e['p'] for e in E}
def dn(s):
    M={'indeedee-f':'Indeedee-Female','indeedee-m':'Indeedee','indeedee':'Indeedee','floette-eternal-mega':'Floette-Mega','basculegion-f':'Basculegion-Female','basculegion-m':'Basculegion','tatsugiri-curly-mega':'Tatsugiri-Mega','meowstic-m-mega':'Meowstic-Mega','meowstic-m':'Meowstic','meowstic-f':'Meowstic-F'}
    if s in M: return M[s]
    return low.get(s)
low={n.lower().replace('. ','-').replace(' ','-').replace("'",''):n for n in mine}
def load(reg):
    o={};miss=[]
    for r in csv.DictReader(open(f'drafteon-m{reg}.csv')):
        n=dn(r['pokemon']); 
        if n: o[n]=int(r['cost'])
        else: miss.append(r['pokemon'])
    return o,miss
if __name__=='__main__':
    MD,m1=load('d'); MC,m2=load('c'); print('unmatched',m1,m2); d=[(n,mine[n],MD[n]) for n in mine if n in MD]; print('M-D board: same price',sum(a==b for _,a,b in d),'of',len(d),'| missing from Drafteon',[n for n in mine if n not in MD]); print('biggest differences (yours vs community):',sorted([(n,a,b,b-a) for n,a,b in d if a!=b],key=lambda x:-abs(x[3]))[:40])
    import importlib; src=open('look2.py').read(); 
    sh=json.load(open('sheets.json')); nm=sh['D4']['names']
    txt=[l for l in open('/dev/stdin')] if False else None
