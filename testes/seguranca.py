"""Tenta injetar código pelo endereço, pela busca e pelo que fica guardado no navegador.
O esperado é True/False sem nenhum True, nenhum host além do local e nenhum cookie.

Rodar: python3 testes/seguranca.py
Precisa de: pip install playwright && playwright install chromium
"""
from comum import S, abrir, U
import collections
P=["<img src=x onerror=window.__x=1>","%3Cimg%20src=x%20onerror=window.__x=1%3E","\"><svg onload=window.__x=1>","'-window.__x=1-'","__proto__","constructor","../../etc","%E0%A4%A","a"*3000]
with S() as p:
  b=abrir(p);c=b.new_context();g=c.new_page();E=[];ext=set()
  g.on('pageerror',lambda e:E.append(str(e)[:120]));g.on('request',lambda r:ext.add(r.url.split('/')[2]));g.on('dialog',lambda d:(E.append('DIALOG'),d.dismiss()))
  for q in P:
    for pre in('','a-','c-','jogo-','t-','calendario-mes-','adversarios--u-','a-flamengo--c-','rodadas--'):
      n=len(E);g.goto('about:blank');g.goto(U+pre+q);g.wait_for_timeout(120)
      ok=g.evaluate("[!!window.__x,(document.querySelector('#m')||{}).innerText?.length||0,!!document.querySelector('#m img')]")
      if ok[0] or ok[1]<20 or ok[2] or len(E)>n:print('> ',pre,q[:30],ok,E[n:])
  # busca e localStorage adulterado
  for q in P[:5]:
    g.goto(U+'inicio');g.reload();g.click('#lupa');g.keyboard.type(q[:60]);g.wait_for_timeout(200);print('> busca',q[:20],g.evaluate("!!window.__x"))
  c.add_init_script("for(const k of ['tema','dal','faixas','pausas','janela'])localStorage.setItem(k,'\"><img src=x onerror=window.__x=1>')");g.goto('about:blank');g.goto(U+'rodadas');g.wait_for_timeout(300);print('> armazenamento',g.evaluate("[!!window.__x,document.querySelector('#m').innerText.length]"));g.goto('about:blank');g.goto(U+'calendario');g.wait_for_timeout(300);print('> armaz. cal',g.evaluate("[!!window.__x,document.querySelector('#m').innerText.length]"))
  print('> erros',collections.Counter(E));print('> hosts',ext);print('> cookies',c.cookies())
