def parse(paths):
    for p in paths:
        for l in open(p):
            f=l.split()
            if len(f)<5 or f[0] not in '01': 
                if len(f)>=8 and f[0] in '01': pass
                else: continue
            if len(f)>=8 and '.' in f[4]: res,oa,ob,xa,xb=f[0],f[2],f[3],f[6],f[7]   # raw runner format
            else: res,oa,ob,xa,xb=f[0],f[1],f[2],f[3],f[4]
            yield int(res),[int(x) for x in oa.split('.')],[int(x) for x in ob.split('.')],xa.split(','),xb.split(',')
