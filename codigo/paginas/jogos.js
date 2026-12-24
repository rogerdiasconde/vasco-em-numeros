import { previstosNoFiltro } from '../calculos/agenda.js';
import { somar } from '../calculos/retrospecto.js';
import { marcados, realizados } from '../nucleo/dados.js';
import { MESES } from '../nucleo/datas.js';
import { atende, endereco, filtros, pagina, RESULTADOS, rotulo, tela } from '../nucleo/endereco.js';
import { esc, plural } from '../nucleo/textos.js';
import { botaoInteiro } from './calendario-endereco.js';
import { barraDeFiltros } from '../pecas/filtros.js';
import { pontoDoCampeonato, tabela, tabelaDeJogos } from '../pecas/linhas.js';

const jogosPorMes = q => {
  const m = new Map();
  q.forEach(j => {
    const k = j.d.slice(0, 7);
    (m.get(k) || m.set(k, []).get(k)).push(j);
  });
  return [...m]
    .map(
      ([k, x]) =>
        `<section class="card"><div class="mh"><h2>${MESES[+k.slice(5) - 1]} de ${k.slice(0, 4)}</h2><span>${plural(x.filter(j => !j.pj).length, 'jogo marcado', 'jogos marcados')}${x.some(j => j.pj) ? ' e ' + plural(x.filter(j => j.pj).length, 'data prevista', 'datas previstas') : ''}</span></div>${tabelaDeJogos(x)}</section>`,
    )
    .join('');
};
const campeonatosFuturos = lv => {
  const z = { ...lv };
  delete z.c;
  const S = filtros.c;
  delete filtros.c;
  const q = [...marcados.filter(j => atende(j, z)), ...previstosNoFiltro()];
  if (S) filtros.c = S;
  const n = new Map();
  q.forEach(j => n.set(j.c, (n.get(j.c) || 0) + 1));
  return `<div class="fc"><a href="${endereco('futuros', z)}" ${filtros.c ? '' : 'aria-current="true"'}>Todos (${q.length})</a>${[
    ...n,
  ]
    .sort((a, b) => b[1] - a[1])
    .map(
      ([c, k]) =>
        `<a href="${endereco('futuros', { ...z, c })}" ${filtros.c == c ? 'aria-current="true"' : ''}>${pontoDoCampeonato(c)}${esc(c)} (${k})</a>`,
    )
    .join('')}</div>`;
};
export function paginaJogos() {
  const lv = { ...filtros };
  delete lv.s;
  delete lv.g;
  delete lv.n;
  const q = realizados.filter(j => atende(j, filtros)),
    fa = marcados.filter(j => atende(j, lv)),
    fut = pagina == 'futuros' || (!q.length && fa.length > 0),
    pro = filtros.g == 'Gols pró',
    n = j => (pro ? j.gp : j.gc),
    o = somar(q);
  const pv = previstosNoFiltro(),
    tds = [...fa, ...pv].sort((a, b) => a.d.localeCompare(b.d)),
    seg = `<div class="seg" role="group" aria-label="Quais jogos"><a href="${endereco('jogos', filtros)}" ${fut ? '' : 'aria-current="true"'}>Realizados (${q.length})</a><a href="${endereco('futuros', lv)}" ${fut ? 'aria-current="true"' : ''}>Futuros (${fa.length})</a></div>`;
  if (fut || (filtros.d && pv.length))
    return `<div><h1>Jogos futuros</h1><p class="mut">${plural(fa.length, 'jogo marcado', 'jogos marcados')}</p></div><div class="ctl">${seg}${botaoInteiro()}</div>${Object.keys(filtros).some(k => k != 'c') ? barraDeFiltros() : ''}${campeonatosFuturos(lv)}${jogosPorMes(tds)}`;
  let H = `<div><h1>${filtros.g ? rotulo('g', filtros.g) : filtros.s ? RESULTADOS[filtros.s] : 'Jogos'}</h1><p class="mut">${q.length ? (filtros.g ? `${pro ? o.gp : o.gc} gols em ${plural(q.length, 'jogo', 'jogos')}` : plural(q.length, 'jogo', 'jogos')) : 'Nenhum jogo realizado com estes filtros'}</p></div>${seg}${barraDeFiltros(1)}`;
  const lst = `<section class="card w"><h2>${filtros.g ? 'Jogos' : 'Do mais recente ao mais antigo'}</h2>${tabelaDeJogos(q.slice().reverse().slice(0, tela.mostrados))}${q.length > tela.mostrados ? '<p style="padding-top:12px"><button id="mais" class="go">Mostrar mais 20</button></p>' : ''}</section>`;
  if (filtros.g && q.length && !filtros.a) {
    const m = new Map();
    q.forEach(j => {
      const x = m.get(j.a) || { v: j.a, n: 0, J: 0 };
      x.n += n(j);
      x.J++;
      m.set(j.a, x);
    });
    const t = [...m.values()].sort((a, b) => b.n - a.n || a.J - b.J);
    H += `<div class="g2">${lst}<section class="card w"><h2>${pro ? 'Em quem o Vasco marcou' : 'Quem marcou no Vasco'}</h2>${tabela(
      '<div class="t go2 h"><span>Adversário</span><span>Gols</span><span>Jogos</span></div>',
      t
        .slice(0, 20)
        .map(
          x =>
            `<div class="t go2"><a class="k" href="${endereco('jogos', { ...filtros, a: x.v })}">${esc(x.v)}</a><span>${x.n}</span><span>${x.J}</span></div>`,
        )
        .join(''),
    )}${t.length > 20 ? `<p class="mut" style="padding-top:10px">Os 20 primeiros de ${t.length} adversários.</p>` : ''}</section></div>`;
  } else if (q.length) H += lst;
  return H;
}
