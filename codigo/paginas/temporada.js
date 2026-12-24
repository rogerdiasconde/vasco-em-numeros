import { pontos, somar } from '../calculos/retrospecto.js';
import { CAMPEONATOS, marcados } from '../nucleo/dados.js';
import { dataCompleta, MESES } from '../nucleo/datas.js';
import { endereco, enderecoDoJogo, filtros } from '../nucleo/endereco.js';
import { placar } from '../nucleo/jogo.js';
import { esc } from '../nucleo/textos.js';
import { campanhaHtml, fatos, tabelaDeSequencias } from '../pecas/blocos.js';
import { nomeComCurto, numeroComLink, tabela } from '../pecas/linhas.js';

export function retrospectiva(q) {
  const t = filtros.t,
    ab = marcados.some(j => j.t == t),
    cs = CAMPEONATOS.filter(c => q.some(j => j.c == c));
  const cp = `<section class="card"><h2>Retrospectiva de ${t}${ab ? ', até agora' : ''}</h2>${tabela(
    '<div class="t cpt h"><span>Campeonato</span><span>Campanha</span><span>J</span><span>V</span><span>E</span><span>D</span><span>Aprov.</span></div>',
    cs
      .map(c => {
        const o = somar(q.filter(j => j.c == c)),
          f = { t, c };
        return `<div class="t cpt"><a class="k" href="${endereco('', f)}">${nomeComCurto(c)}</a><span>${marcados.some(j => j.t == t && j.c == c) ? 'Em disputa' : campanhaHtml(c, t)}</span>${numeroComLink(o.J, f)}${['V', 'E', 'D'].map(x => numeroComLink(o[x], { ...f, s: x })).join('')}<span>${o.ap}</span></div>`;
      })
      .join(''),
  )}</section>`;
  const ms = new Map();
  q.forEach(j => {
    const k = j.d.slice(0, 7);
    (ms.get(k) || ms.set(k, []).get(k)).push(j);
  });
  const X = [...ms].map(([k, x]) => ({ k, x, o: somar(x) })),
    bom = X.filter(x => x.o.J > 2),
    av = x => pontos(x.o) / x.o.J,
    mb = bom.length > 1 && bom.reduce((a, b) => (av(b) > av(a) ? b : a)),
    mp = bom.length > 1 && bom.reduce((a, b) => (av(b) < av(a) ? b : a)),
    nmM = k => (k.slice(0, 4) == t ? MESES[+k.slice(5) - 1] : MESES[+k.slice(5) - 1].slice(0, 3) + '/' + k.slice(2, 4));
  const mes = `<section class="card"><h2>Mês a mês</h2>${mb && av(mb) != av(mp) ? `<p class="mut">Melhor mês: ${nmM(mb.k).toLowerCase()}, com ${mb.o.ap}. Pior: ${nmM(mp.k).toLowerCase()}, com ${mp.o.ap}.</p>` : ''}${tabela('<div class="t mez h"><span>Mês</span><span></span><span>J</span><span>V</span><span>E</span><span>D</span><span>Aprov.</span></div>', X.map(({ k, o, x }) => `<div class="t mez"><a class="k" href="#calendario-mes-${k}-01">${nmM(k)}</a><span class="mj">${x.map(j => `<a class="${j.s}" href="#${enderecoDoJogo(j)}" title="${placar(j)}, ${dataCompleta(j.d)}, ${esc(j.c)}"></a>`).join('')}</span><span>${o.J}</span><span>${o.V}</span><span>${o.E}</span><span>${o.D}</span><span>${o.ap}</span></div>`).join(''))}</section>`;
  return (
    cp +
    (q.length > 4
      ? `<div class="par">${mes}<div class="col2"><section class="card"><h2>Sequências do ano</h2>${tabelaDeSequencias(q, ab)}</section>${fatos(q)}</div></div>`
      : '')
  );
}
