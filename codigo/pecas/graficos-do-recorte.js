import { naRodada } from '../calculos/campanha.js';
import { agrupar } from '../calculos/retrospecto.js';
import { posicaoNaSerieB, realizados } from '../nucleo/dados.js';
import { endereco, filtros } from '../nucleo/endereco.js';
import { $, plural } from '../nucleo/textos.js';
import { graficoDeColunas, ligarDica } from './graficos.js';
import { colunasDeJogos, fileirasDeJogos, LEGENDA_DOS_JOGOS, maiorGrupo } from './jogo-a-jogo.js';

let jogosDoGrafico = null;
let tipoDeGrafico = 'r';
export function escolherGrafico(v) {
  tipoDeGrafico = v;
}
export function graficosDoRecorte(q) {
  if (q.length < 2) return '';
  if (filtros.t) {
    if (Object.keys(filtros).length == 1) return '';
    return q.length > 4
      ? `<section class="card"><h2>Jogo a jogo, por mês</h2>${LEGENDA_DOS_JOGOS}${colunasDeJogos(q, 1)}</section>`
      : '';
  }
  {
    const anos1 = new Set(q.map(j => j.t)).size;
    if (anos1 == 1)
      return q.length > 4
        ? `<section class="card"><h2>Jogo a jogo, por mês</h2>${LEGENDA_DOS_JOGOS}${colunasDeJogos(q, 1)}</section>`
        : '';
    if (maiorGrupo(q, j => j.t) <= 14)
      return `<section class="card"><h2>Jogo a jogo, por ano</h2>${LEGENDA_DOS_JOGOS}${colunasDeJogos(q)}</section>`;
  }
  const T = new Set(q.map(j => j.t)).size,
    sq = q.length <= (filtros.a ? 200 : 80);
  if (T < 2)
    return sq
      ? `<section class="card"><h2>Jogo a jogo</h2><p class="mut">Do primeiro ao último</p>${fileirasDeJogos(q)}</section>`
      : '';
  jogosDoGrafico = q;
  return `<section class="card"><div class="ctl"><h2>Gráficos</h2>${
    T > 1
      ? `<div class="seg" role="group" aria-label="Gráfico">${[
          ['r', 'Resultados'],
          ['g', 'Gols'],
          ['a', 'Aproveit.'],
        ]
          .map(([v, t]) => `<button data-gm="${v}" ${tipoDeGrafico == v ? 'aria-current="true"' : ''}>${t}</button>`)
          .join('')}</div>`
      : ''
  }</div>${
    T > 1
      ? `<h3 class="sub">${tipoDeGrafico == 'r' ? 'Jogos por temporada' : tipoDeGrafico == 'g' ? 'Gols feitos e sofridos por temporada' : 'Aproveitamento por temporada'}</h3>${tipoDeGrafico == 'a' ? '<p class="mut">Parte dos pontos em disputa que o Vasco ganhou</p>' : ''}${
          tipoDeGrafico == 'a'
            ? ''
            : `<div class="vl lgd">${(tipoDeGrafico == 'r'
                ? [
                    ['bv', 'Vitórias'],
                    ['be', 'Empates'],
                    ['bd', 'Derrotas'],
                  ]
                : [
                    ['gn1', 'Gols feitos'],
                    ['gn2', 'Gols sofridos'],
                  ]
              )
                .map(([c, t]) => `<span><i class="${c}"></i>${t}</span>`)
                .join('')}</div>`
        }<div class="gf" id="g4"></div>`
      : ''
  }</section>`;
}
export function desenharGraficosDoRecorte() {
  const el = $('#g4');
  if (el && jogosDoGrafico) {
    const T = agrupar(jogosDoGrafico, 't').reverse(),
      D = T.map(x => ({
        l: "'" + x.v.slice(2),
        h: endereco('jogos', { ...filtros, t: x.v }),
        a: `${x.v}: ${plural(x.J, 'jogo', 'jogos')}, ${x.V} V, ${x.E} E, ${x.D} D, gols ${x.gp} a ${x.gc}, ${x.ap}`,
        v:
          tipoDeGrafico == 'r'
            ? [x.D, x.E, x.V]
            : tipoDeGrafico == 'g'
              ? [x.gp, x.gc]
              : [Math.round(((3 * x.V + x.E) / (3 * x.J)) * 100)],
      }));
    el.dataset.m = tipoDeGrafico;
    graficoDeColunas(
      el,
      D,
      tipoDeGrafico == 'r' ? ['sd', 'se', 'sv'] : tipoDeGrafico == 'g' ? ['gn1', 'gn2'] : ['s1'],
      {
        g: tipoDeGrafico == 'g',
        mx: tipoDeGrafico == 'a' ? 100 : 0,
        u: tipoDeGrafico == 'r' ? 'Jogos' : tipoDeGrafico == 'g' ? 'Gols' : 'Aproveitamento',
        s: tipoDeGrafico == 'a' ? '%' : '',
        a: 'Gráfico por temporada. Os números estão nas tabelas da página.',
      },
    );
  }
  const e5 = $('#g5');
  if (e5) {
    const c = filtros.c,
      Y = [];
    for (let y = 2006; y <= +realizados.at(-1).t; y++) Y.push('' + y);
    const v = t => (c == 'Brasileirão' ? naRodada(t, 38)?.pos : posicaoNaSerieB[t]),
      W = e5.clientWidth,
      H = 260,
      l = 30,
      b = 24,
      t0 = 24,
      st = (W - l) / Y.length,
      x = i => l + st * (i + 0.5),
      y = p => t0 + ((p - 1) * (H - t0 - b - 8)) / 19;
    let d = '',
      pen = 0;
    Y.forEach((t, i) => {
      const p = v(t);
      if (!p) {
        pen = 0;
        return;
      }
      d += (pen ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(p).toFixed(1);
      pen = 1;
    });
    const D = Y.map((t, i) => ({
      h: v(t) ? endereco('', { c, t }) : '',
      a: v(t) ? `${t}: ${v(t)}º lugar` : `${t}: sem participação`,
    }));
    e5.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="group" aria-label="Posição final em cada temporada"><rect class="zr" x="${l}" y="${y(16.5)}" width="${W - l}" height="${y(20) - y(16.5) + 8}" rx="4"/>${[1, 5, 10, 15, 20].map(p => `<line class="gl" x1="${l}" x2="${W}" y1="${y(p)}" y2="${y(p)}"/><text x="${l - 6}" y="${y(p) + 4}" text-anchor="end">${p}º</text>`).join('')}<path d="${d}" fill="none" stroke="var(--n1)" stroke-width="2" stroke-linejoin="round"/>${Y.map(
      (t, i) => {
        const p = v(t);
        return `<g data-b="${i}" tabindex="${p ? 0 : -1}" role="link" aria-label="${D[i].a}"><rect x="${l + st * i}" y="0" width="${st}" height="${H}" fill="transparent"/>${
          p
            ? `<circle cx="${x(i)}" cy="${y(p)}" r="5" fill="var(--n1)" stroke="var(--bg)" stroke-width="2"/><text class="fo" x="${x(i)}" y="${
                y(p) +
                (() => {
                  const n = [v(Y[i - 1]), v(Y[i + 1])].filter(Boolean);
                  return n.length && n.reduce((a, b) => a + b, 0) / n.length < p ? 20 : -10;
                })()
              }" text-anchor="middle" ${st > 24 ? '' : 'style="font-size:10.5px"'}>${p}º</text>`
            : ''
        }${st > 28 || (Y.length - 1 - i) % 2 == 0 ? `<text x="${x(i)}" y="${H - 5}" text-anchor="middle">'${t.slice(2)}</text>` : ''}</g>`;
      },
    ).join('')}</svg><div class="tp" hidden></div>`;
    const g = (e => e)(e5);
    ligarDica(g, D, W, st, H, l);
  }
}
