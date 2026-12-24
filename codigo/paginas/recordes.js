import { agrupar, pontos } from '../calculos/retrospecto.js';
import { marcados, realizados } from '../nucleo/dados.js';
import { atende, endereco, filtros } from '../nucleo/endereco.js';
import { tabelaDeSequencias } from '../pecas/blocos.js';
import { barraDeFiltros } from '../pecas/filtros.js';
import { tabela, tabelaDeJogos } from '../pecas/linhas.js';

export function paginaRecordes() {
  const q = realizados.filter(j => atende(j, filtros)),
    sd0 = j => j.gp - j.gc,
    rec = (a, b) => b.d.localeCompare(a.d),
    top = (f, x) => q.filter(f).sort(x).slice(0, 5),
    H = [`<div><h1>Recordes</h1></div>${barraDeFiltros('r')}`];
  if (!q.length) return H[0] + '<p>Nenhuma partida neste recorte.</p>';
  H.push('<nav class="ir" aria-label="Nesta página"></nav>');
  const bl = (t, x) => (x.length ? `<section class="card"><h2>${t}</h2>${tabelaDeJogos(x)}</section>` : '');
  H.push(
    bl(
      'Maiores vitórias',
      top(
        j => j.s == 'V',
        (a, b) => sd0(b) - sd0(a) || b.gp - a.gp || rec(a, b),
      ),
    ),
    bl(
      'Maiores derrotas',
      top(
        j => j.s == 'D',
        (a, b) => sd0(a) - sd0(b) || b.gc - a.gc || rec(a, b),
      ),
    ),
    bl(
      'Jogos com mais gols',
      top(
        () => 1,
        (a, b) => b.gp + b.gc - a.gp - a.gc || rec(a, b),
      ),
    ),
  );
  const S = `<section class="card"><h2>Maiores sequências</h2>${tabelaDeSequencias(q, !filtros.t && !filtros.n)}</section>`;
  let T = '';
  if (!filtros.t) {
    const y = agrupar(q, 't').filter(x => !marcados.some(j => j.t == x.v && atende(j, filtros))),
      mn = filtros.a || filtros.m || filtros.c ? 3 : 10,
      z = y.filter(x => x.J >= mn),
      lin = (n, X, v, tx, men) => {
        if (!X.length) return '';
        const m = (men ? Math.min : Math.max)(...X.map(v)),
          w = X.filter(x => v(x) == m);
        return m || men
          ? `<div class="t rs3"><b>${n}</b><span>${tx(w[0])}</span><span>${w
              .slice(0, 3)
              .map(x => `<a class="n" href="${endereco('', { ...filtros, t: x.v })}">${x.v}</a>`)
              .join(', ')}${w.length > 3 ? ` <em>e mais ${w.length - 3}</em>` : ''}</span></div>`
          : '';
      },
      r1 = n => n.toFixed(2).replace('.', ',');
    if (y.length > 1)
      T = `<section class="card"><h2>Temporadas</h2>${tabela(
        '<div class="t rs3 h"><span></span><span>Marca</span><span>Ano</span></div>',
        lin(
          'Mais vitórias',
          y,
          x => x.V,
          x => x.V,
        ) +
          lin(
            'Melhor aproveitamento',
            z,
            x => pontos(x) / x.J,
            x => x.ap,
          ) +
          lin(
            'Pior aproveitamento',
            z,
            x => pontos(x) / x.J,
            x => x.ap,
            1,
          ) +
          lin(
            'Mais gols feitos',
            y,
            x => x.gp,
            x => x.gp,
          ) +
          lin(
            'Mais gols por jogo',
            z,
            x => x.gp / x.J,
            x => r1(x.gp / x.J),
          ) +
          lin(
            'Menos gols sofridos por jogo',
            z,
            x => x.gc / x.J,
            x => r1(x.gc / x.J),
            1,
          ) +
          lin(
            'Mais derrotas',
            y,
            x => x.D,
            x => x.D,
          ),
      )}${z.length < y.length ? `<p class="mut" style="padding-top:10px">Médias: anos com pelo menos ${mn} jogos.</p>` : ''}</section>`;
  }
  H.push(`<div class="par">${S}${T}</div>`);
  return H.join('');
}
