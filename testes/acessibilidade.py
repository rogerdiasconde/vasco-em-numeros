"""Contraste, tamanho dos botões e tabelas para o leitor de tela, com o axe, em várias telas.
Antes, uma vez: npm install --prefix testes axe-core

Rodar: python3 testes/acessibilidade.py
Precisa de: pip install playwright && playwright install chromium
"""
from comum import S, abrir, U
import sys
from pathlib import Path
AX=(Path(__file__).parent/'node_modules/axe-core/axe.min.js').read_text();V={}
with S() as p:
  b=abrir(p)
  for w,dk,dal in((1366,'light',0),(1366,'dark',0),(390,'light',0),(390,'dark',1),(1366,'light',1)):
    c=b.new_context(viewport={'width':w,'height':850},color_scheme=dk);c.add_init_script(f"try{{localStorage.setItem('dal','{dal}')}}catch(e){{}}");g=c.new_page()
    for h in('inicio','jogos','calendario-mes-2027-07-01','calendario-mes-2026-10-01','calendario-lista-2026-10-01','adversarios--u-sp','competicoes','tecnicos','estadios','temporadas','rodadas','recordes','jogadores','jogadores-contra','jogadores-cartoes','jogo-x-20191208-62','jogador-x-JG0002','penaltis','penaltis-goleiros','penaltis-cobradores','a-flamengo','t-2024','c-carioca','jogo-2018-11','sobre'):
      g.goto('about:blank');g.goto(U+h);g.wait_for_selector('#m h1');g.wait_for_timeout(120);g.evaluate(AX)
      for v in g.evaluate("axe.run(document,{runOnly:{type:'rule',values:['color-contrast','target-size','aria-required-children','aria-required-parent','aria-allowed-attr','aria-valid-attr-value','aria-roles','nested-interactive']}}).then(r=>r.violations.flatMap(v=>v.nodes.map(n=>{const e=document.querySelector(n.target[0]),q=e.closest('[class]');return [v.id,(e.parentElement.closest('[id]')||{}).id+' '+e.parentElement.className+'>'+e.tagName+'.'+e.className,e.outerHTML.slice(0,90),((n.any[0]||{}).message||'').slice(0,130)]})))"):
        k=(v[0],v[1]);V.setdefault(k,[0,h,w,dk,dal,v[2],v[3]]);V[k][0]+=1
      # cada linha da tabela tem uma célula para cada título, e todo título tem nome
      for x in g.evaluate('''()=>[...document.querySelectorAll('#m [role=table]')].flatMap(t=>{const [h,...l]=[...t.querySelectorAll('[role=row]')],n=h.children.length,ruim=[...l.filter(r=>r.children.length!=n),...[...h.children].filter(c=>!(c.getAttribute('aria-label')||c.textContent.trim()))];return ruim.slice(0,1).map(r=>[t.getAttribute('aria-label')||'sem nome',r.outerHTML.slice(0,120)])})'''):
        V.setdefault(('tabela',x[0]),[0,h,w,dk,dal,x[1],'']);V[('tabela',x[0])][0]+=1
      if h in('penaltis-goleiros','tecnicos','jogadores') and not g.locator('#m [role=table] [role=columnheader]').count():V[('tabela','sem marcação em '+h)]=[1,h,w,dk,dal,'','']
# Quadradinhos do "Mês a mês": têm 17 px para caber um mês inteiro na linha. A área de toque tem a altura da linha,
# mas o axe mede só o desenho. Tirar daqui se mudar.
CONHECIDOS={('target-size',lugar) for lugar in ('m mj>A.V','m mj>A.D','m mj>A.E')}
novos={k:v for k,v in V.items() if k not in CONHECIDOS}
for k,v in sorted(novos.items(),key=lambda x:-x[1][0])[:40]:print(' X',k,v)
print(len(V)-len(novos),'aviso(s) conhecido(s)')
print(f'{len(novos)} problema(s) novo(s)' if novos else 'Tudo certo')
sys.exit(bool(novos))
