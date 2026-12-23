"""Accessibility check of the web app in every view (WCAG 2.2 A and AA).

Needs Playwright and axe-core:  npm i axe-core ; python3 -m http.server 8137  (in the repo root)
    python3 research/check_a11y.py path/to/axe.min.js [url]

For each view, on a desktop and a phone screen:
  * axe-core rules for WCAG 2.0, 2.1 and 2.2, levels A and AA
  * contrast of every visible piece of text, measured from the computed colours (4.5 to 1, or 3 to 1 for large text), disabled controls included
  * the smallest text size on the page, and any control smaller than 24 by 24 pixels
  * sideways scrolling, and text at 200 percent
"""
import sys, os, json
from playwright.sync_api import sync_playwright
AXE = open(sys.argv[1]).read(); URL = sys.argv[2] if len(sys.argv) > 2 else 'http://localhost:8137/'
MEASURE = r"""()=>{
 const P=(s)=>{const m=s.match(/[\d.]+/g).map(Number);return [m[0],m[1],m[2],m[3]===undefined?1:m[3]]};
 const L=(c)=>{const f=c.slice(0,3).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4});return .2126*f[0]+.7152*f[1]+.0722*f[2]};
 const mix=(a,b)=>[0,1,2].map(k=>a[k]*a[3]+b[k]*(1-a[3])).concat(1);
 const bg=(e)=>{const st=[];for(let x=e;x;x=x.parentElement){const c=P(getComputedStyle(x).backgroundColor);if(c[3]>0){st.push(c);if(c[3]===1)break;}}let r=[255,255,255,1];for(const c of st.reverse())r=mix(c,r);return r};
 const top=document.querySelector('dialog[open]')||document.body,out={n:0,min:99,low:[],small:[],tiny:[]};
 const vis=(e)=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>1&&r.height>1&&s.visibility!=='hidden'&&!e.closest('.sr')&&!(e.closest('#toast')&&!document.querySelector('#toast.on'))};
 const w=document.createTreeWalker(top,NodeFilter.SHOW_TEXT);const seen=[];while(w.nextNode()){if(w.currentNode.data.trim()&&vis(w.currentNode.parentElement))seen.push([w.currentNode.parentElement,null]);}
 top.querySelectorAll('input,select').forEach(e=>{if(vis(e)&&!['checkbox'].includes(e.type)){seen.push([e,null]);if(e.placeholder)seen.push([e,'::placeholder']);}});
 for(const [e,ps] of seen){const s=getComputedStyle(e,ps||undefined);let op=1;for(let x=e;x;x=x.parentElement)op*=+getComputedStyle(x).opacity;const B=bg(e),c=P(s.color);c[3]*=op;const F=mix(c,B),a=L(F),b=L(B),q=(Math.max(a,b)+.05)/(Math.min(a,b)+.05),px=parseFloat(s.fontSize),big=px>=24||(px>=18.66&&+s.fontWeight>=700);out.n++;out.min=Math.min(out.min,q);const t=(e.innerText||e.placeholder||e.value||e.tagName).slice(0,40);if(q<(big?3:4.5))out.low.push([t,+q.toFixed(2)]);if(px<14)out.small.push([t,px]);}
 top.querySelectorAll('button,input,select,a').forEach(e=>{if(!vis(e))return;const l=e.closest('label')&&e.type==='checkbox'?e.closest('label'):e,r=l.getBoundingClientRect();if(r.width<24||r.height<24)out.tiny.push([(e.innerText||e.ariaLabel||e.id||'').slice(0,30),Math.round(r.width)+'x'+Math.round(r.height)]);});
 out.fonts=Math.min(...seen.map(x=>parseFloat(getComputedStyle(x[0]).fontSize)));out.wide=document.documentElement.scrollWidth-innerWidth;return out}"""
AUTO = """()=>{const R=window.__room,rng=R.D.rngOf(5);let c=0;while(R.S.turn<R.S.order.length&&R.S.order[R.S.turn]!==R.S.me&&c++<60){const i=R.D.autoPick(R.D.cloneState(R.S),R.S.order[R.S.turn],rng,R.D.OPP);const q=document.querySelector('#q');q.value=R.D.E[i].n;q.dispatchEvent(new Event('input'));[...document.querySelectorAll('#hits li')].find(b=>+b.dataset.i===i).click();}}"""
bad = 0
def look(g, name):
    global bad; g.wait_for_timeout(150); r = g.evaluate("async()=>{const r=await axe.run(document,{runOnly:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa','best-practice']});const f=(L)=>L.map(v=>[v.id,v.nodes.length,v.nodes[0].html.slice(0,140)]);return {bad:f(r.violations),ask:f(r.incomplete),ok:r.passes.length}}"); m = g.evaluate(MEASURE)
    bad += len(r['bad']) + len(m['low']) + len(m['small']) + len(m['tiny']) + (m['wide'] > 0); print(f"{name:34s} axe {r['ok']} passed, {len(r['bad'])} failed | {m['n']} texts, lowest contrast {m['min']:.2f}, smallest text {m['fonts']:.0f}px, sideways scroll {max(0, m['wide'])}px")
    for k in ('low', 'small', 'tiny'):
        if m[k]: print('   ', k, m[k][:8])
    for x in r['bad']: print('    FAIL', x)
    for x in r['ask']: print('    by eye', x[0], x[1], x[2][:100])
with sync_playwright() as p:
    b = p.chromium.launch(); route = None
    if os.environ.get('SPRITES'): sys.path.insert(0, os.environ['SPRITES']); from lib import route
    for tag, vp in (('desktop', (1440, 1000)), ('phone', (390, 844)), ('200%', (720, 500))):
        c = b.new_context(viewport={'width': vp[0], 'height': vp[1]}, bypass_csp=True); g = c.new_page()
        if route: g.route('**/play.pokemonshowdown.com/**', route)
        g.add_init_script(AXE); g.goto(URL); g.wait_for_selector('#setup[open]'); look(g, f'{tag}: setup'); g.click('#sx'); look(g, f'{tag}: before the draft'); g.click('#btnSetup'); g.click('#sn button[data-v="3"]'); g.click('#sm button[data-v="1"]'); g.click('#sgo'); g.wait_for_timeout(3000); look(g, f'{tag}: another coach picking')
        k = 0
        while g.evaluate("window.__room.S.turn<window.__room.S.order.length") and k < 14:
            g.evaluate(AUTO); 
            if g.evaluate("window.__room.S.turn>=window.__room.S.order.length"): break
            g.wait_for_selector('[data-pick]'); g.wait_for_timeout(4000 if k == 0 else 50)
            if k == 0: look(g, f'{tag}: your pick')
            if k == 2:
                g.wait_for_function('window.__room.rec.done>=1', timeout=120000); look(g, f'{tag}: your pick, search finished'); g.fill('#q', 'char'); look(g, f'{tag}: name suggestions'); g.keyboard.press('Escape'); g.locator('.mon.taken').first.hover(); look(g, f'{tag}: name on hover'); g.click('#fe'); look(g, f'{tag}: editing points'); g.click('.mon.alt'); g.fill('#np', '3'); look(g, f'{tag}: card while editing'); g.click('#nps'); look(g, f'{tag}: message and changed points'); g.click('#fz'); g.click('#fe'); g.check('#fn'); look(g, f'{tag}: names shown'); g.uncheck('#fn'); g.fill('#fq', 'zzz'); look(g, f'{tag}: no match'); g.fill('#fq', ''); g.locator('.mon.taken').first.click(); look(g, f'{tag}: card of a taken one'); g.click('#cx')
            g.click('[data-pick]'); k += 1
        look(g, f'{tag}: draft finished'); g.click('#tab-teams'); look(g, f'{tag}: rosters'); g.locator('[data-add]').first.click(); look(g, f'{tag}: add a Pokémon'); g.click('#cx'); g.click('#tab-prep'); look(g, f'{tag}: weekly prep'); c.close()
    b.close()
print('problems found:', bad); sys.exit(1 if bad else 0)
