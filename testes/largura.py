"""Mede se alguma tela passa da largura ou corta nomes ou minutos, de 320 a 1366 px.

Rodar: python3 testes/largura.py
"""
from comum import S, abrir, U
import sys
problemas=[]
def problema(*partes):problemas.append(partes);print(*partes)
with S() as p:
  b=abrir(p)
  # largura e nomes cortados
  for w in(320,360,390,412,701,768,820,901,1000,1180,1280,1366):
    g=b.new_page(viewport={'width':w,'height':850});g.on('pageerror',lambda e:problema('ERRO',e))
    for h in('inicio','jogos','jogos--c-libertadores','jogos--c-sul-americana','jogos--t-2009','jogos--t-2010','jogos--c-copa-do-brasil','calendario-mes-2024-04-01','adversarios','temporadas','competicoes','a-flamengo','t-2024','n-rafael-paiva','c-carioca','e-maracana','rodadas','recordes','jogadores','jogadores-contra','jogadores-cartoes','jogo-x-20191208-62','jogo-x-20260805-41','jogo-x-20180329-18','jogador-x-JG0002','penaltis','penaltis-goleiros','penaltis-cobradores','t-2024--c-brasileirao','sobre'):
      g.goto('about:blank');g.goto(U+h);g.wait_for_selector('#m h1');g.wait_for_timeout(120)
      for _ in range(3):
        if h.startswith('jogos') and g.locator('#mais').count():g.click('#mais')
      o=g.evaluate("document.documentElement.scrollWidth-innerWidth");c=g.evaluate("[...new Set([...document.querySelectorAll('.gm .ho,.gm .aw')].filter(e=>{if(!e.clientWidth)return 0;const r=document.createRange();r.selectNodeContents(e);return r.getBoundingClientRect().width>e.clientWidth+1}).map(e=>e.innerText))]")
      c+=g.evaluate("[...document.querySelectorAll('.tot>*,.g9 .cp4,.edt>*,.es b')].filter(e=>e.offsetWidth&&getComputedStyle(e).visibility!='hidden'&&e.scrollWidth>e.clientWidth+1).map(e=>e.innerText)")
      # minuto dos gols e dos cartões: não pode ser cortado nem encostar no nome
      c+=g.evaluate("[...document.querySelectorAll('.gol>:first-child,.crt>:first-child')].filter(e=>{const r=document.createRange();r.selectNodeContents(e);return r.getBoundingClientRect().right>e.nextElementSibling.getBoundingClientRect().left-4||getComputedStyle(e).overflow!='visible'&&e.scrollWidth>e.clientWidth}).map(e=>e.innerText)")
      if o>0 or c:problema('PROBLEMA',w,h,o,c)
print('fim')
sys.exit(bool(problemas))
