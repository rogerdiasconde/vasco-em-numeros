import { anosDisputados, campanha, melhorCampanha } from '../calculos/campanha.js';
import { agrupar, jogosSem, maiorSequencia, mataMata, somar, TIPOS_DE_SEQUENCIA } from '../calculos/retrospecto.js';
import { classificacao, estadiosJuntos, estadiosNoMesmoLugar, jogos, realizados } from '../nucleo/dados.js';
import { dataCompleta, diaMes } from '../nucleo/datas.js';
import { comFiltro, endereco, enderecoDoJogo, filtros, LISTAS, NOME_DA_LISTA, valorDe } from '../nucleo/endereco.js';
import { confronto, nomeDaRodada, placar, trofeu } from '../nucleo/jogo.js';
import { $, esc, plural, porcento, slug } from '../nucleo/textos.js';
import { linhaDupla, linkDaData, numeroComLink, provisorio, rodadaComCurta, tabela } from './linhas.js';

export function tabus(q, f, sg) {
  const T = [],
    at = (x, min, t, g) => {
      const a = jogosSem(x, 'V'),
        b = jogosSem(x, 'D'),
        n = Math.max(a, b);
      if (n < min) return;
      const l = x.findLast(j => j.s == (a > b ? 'V' : 'D'));
      T.push({
        n,
        h: linhaDupla(
          `<a class="k" href="${endereco('', g)}">${t}</a>`,
          `${n} jogos sem ${a > b ? 'vencer' : 'perder'}`,
          l
            ? `<span class="lbl">${a > b ? 'Última vitória' : 'Última derrota'}: </span><a href="#${enderecoDoJogo(l)}">${placar(l)}</a>`
            : `Nenhuma ${a > b ? 'vitória' : 'derrota'}`,
          l ? dataCompleta(l.d) : '',
        ),
      });
    };
  const by = (k, min, t, max) => {
    if (f[k]) return;
    const i = T.length;
    agrupar(q, k).forEach(x =>
      at(
        q.filter(j => valorDe(j, k) == x.v),
        min,
        t(x.v),
        { ...f, [k]: x.v },
      ),
    );
    T.splice(
      i,
      1e3,
      ...T.slice(i)
        .sort((a, b) => b.n - a.n)
        .slice(0, max),
    );
  };
  if (!sg) at(q, 2, 'No geral', f);
  if (f.a) {
    by('m', 3, v => (v == 'Casa' ? 'Mando do Vasco' : 'Mando do adversário'), 2);
    by('e', 3, v => esc(v), 6);
  } else if (f.e) by('a', 3, v => 'Contra ' + esc(v), 8);
  return T.length
    ? `<section class="card w"><h2>Tabus <small>desde 2006</small></h2>${tabela('', T.map(x => x.h).join(''))}</section>`
    : '';
}
export function fatos(q) {
  if (!q.length) return '';
  const o = [],
    g = j => j;
  const best = (s, f) => q.filter(j => j.s == s).sort((x, y) => f(y) - f(x) || y.d.localeCompare(x.d))[0];
  const w = best('V', j => (j.gp - j.gc) * 100 + j.gp),
    l = best('D', j => (j.gc - j.gp) * 100 + j.gc);
  if (w) o.push(['Maior vitória', g(w)]);
  if (l) o.push(['Maior derrota', g(l)]);
  const g4 = q.findLast(j => j.gp >= 4);
  if (g4 && g4 != w) o.push(['Última vez com 4 gols ou mais', g(g4)]);
  const p = q.filter(j => j.p);
  if (p.length) {
    const v = p.filter(j => {
      const [a, b] = j.p.split('x');
      return +a > +b;
    }).length;
    const u = p.at(-1);
    o.push(['Pênaltis', u, plural(v, 'vencida', 'vencidas') + ', ' + plural(p.length - v, 'perdida', 'perdidas')]);
  }
  return `<section class="card w"><h2>Fique sabendo</h2>${tabela(
    '',
    o
      .map(([a, j, x]) => {
        const l = `<a href="#${enderecoDoJogo(j)}">${placar(j)}</a>`;
        return linhaDupla(
          a,
          x || l,
          x
            ? `Última: <a href="#${enderecoDoJogo(j)}">${placar(j)}, ${j.p.replace('x', '\u00a0×\u00a0')} nos pênaltis</a>`
            : `${esc(j.c)}, ${esc(nomeDaRodada(j.f))}`,
          dataCompleta(j.d),
        );
      })
      .join(''),
  )}</section>`;
}
export const numerosGerais = (q, b) => {
  const o = somar(q),
    B = b || filtros,
    c = (n, l, f) =>
      n
        ? `<a href="${endereco('jogos', { ...B, ...f })}"><b>${n}</b><span>${l}</span></a>`
        : `<div><b>0</b><span>${l}</span></div>`,
    z = { ...B };
  delete z.s;
  delete z.g;
  const s = (k, l) =>
    o[k]
      ? `<a href="${endereco('jogos', { ...z, s: k })}"><b>${o[k]}</b><span>${l}</span></a>`
      : `<div><b>0</b><span>${l}</span></div>`;
  return `<div class="sw"><div class="st">${c(o.J, 'Jogos')}${s('V', 'Vitórias')}${s('E', 'Empates')}${s('D', 'Derrotas')}${c(o.gp, 'Gols feitos', { g: 'Gols pró' })}${c(o.gc, 'Gols sofridos', { g: 'Gols contra' })}<div><b>${o.ap}</b><span>Aproveit.</span></div></div></div>`;
};
export const trilha = ks => {
  if (ks.length != 1) return '';
  const k = ks[0],
    g = Object.keys(LISTAS).find(p => LISTAS[p] == k);
  if (!g) return '';
  let o = '';
  if (k == 't') {
    const a = [...new Set(jogos.map(j => j.t))],
      i = a.indexOf(filtros.t);
    o =
      (i > 0 ? `<a href="${endereco('', { t: a[i - 1] })}">‹ ${a[i - 1]}</a>` : '') +
      (a[i + 1] ? `<a href="${endereco('', { t: a[i + 1] })}">${a[i + 1]} ›</a>` : '');
  }
  return `<nav class="mg"><a href="#${g}">${k == 't' ? 'Todas as temporadas' : '‹ ' + NOME_DA_LISTA[k]}</a>${o}</nav>`;
};
const ATALHOS = [
  [/^Retrospectiva/, 'Resumo'],
  [/^Maiores (v|d)|^Jogos com/, 'Jogos'],
  [/^Maiores s/, 'Sequências'],
  [/^Temporadas/, 'Temporadas'],
  [/^Último|^Edição de|^Próximos/, 'Jogos'],
  [/^Edição por/, 'Edições'],
  [/^Tabus/, 'Tabus'],
  [/^Gráficos|^Jogo a jogo|^Posição/, 'Gráficos'],
  [/^Por /, 'Detalhes'],
  [/^Comparar/, 'Comparar'],
];
export function montarAtalhos() {
  const n = $('nav.ir');
  if (!n) return;
  const v = new Set(),
    o = [];
  document.querySelectorAll('#m section.card').forEach(c => {
    const t = c.querySelector('h2')?.textContent || '',
      x = ATALHOS.find(([r]) => r.test(t));
    if (x && !v.has(x[1])) {
      v.add(x[1]);
      c.id = 's-' + x[1];
      o.push(x[1]);
    }
  });
  n.innerHTML = o.length > 2 ? o.map(x => `<button data-ir="s-${x}">${x}</button>`).join('') : '';
  n.hidden = o.length < 3;
}
export function painel(q, fu) {
  const o = somar(q),
    a = jogosSem(q, 'V'),
    b = jogosSem(q, 'D'),
    sv = a >= b,
    n = Math.max(a, b),
    u = q.findLast(j => j.s == (sv ? 'V' : 'D')),
    p = fu[0],
    mi = maiorSequencia(q, j => j.s != 'D'),
    z = { ...filtros };
  delete z.s;
  delete z.g;
  const lk = (k, v, t) =>
      `<${v ? `a href="${endereco('jogos', { ...z, ...k })}"` : 'span'}><b>${v}</b>${t ? `<em>${t}</em>` : ''}</${v ? 'a' : 'span'}>`,
    bx = (l, v, e = '', c = '') => `<div class="hb ${c}"><span>${l}</span>${v}${e ? `<em>${e}</em>` : ''}</div>`,
    ks = Object.keys(filtros),
    ys = [...new Set(q.map(j => j.t))],
    mt = filtros.c && ks.length == 1 && mataMata(q),
    mc = filtros.c && ks.length == 1 ? melhorCampanha(filtros.c) : '',
    ex =
      (mc ? bx('Melhor campanha', `<b>${mc.slice(0, mc.indexOf(' em '))}</b>`, mc.slice(mc.indexOf(' em ') + 1)) : '') +
      (mt ? bx('Mata-mata', `<b>${mt.a} de ${mt.a + mt.b}</b>`, 'confrontos vencidos') : '') +
      (filtros.n && !filtros.t
        ? bx(
            ys.length > 1 ? 'Temporadas' : 'Temporada',
            `<b>${ys.length > 2 ? ys[0] + ' a ' + ys.at(-1) : ys.join(' e ')}</b>`,
            ys.length > 2 ? ys.length + ' temporadas' : '',
          )
        : ''),
    md = (m, t) => {
      const x = somar(q.filter(j => j.m == m));
      return x.J
        ? `<a class="hb" href="${endereco('jogos', { ...z, m })}"><span>${t}, ${plural(x.J, 'jogo', 'jogos')}</span><b>${x.ap}</b>${barraDeResultados(x, 0)}<em>${x.V} V, ${x.E} E, ${x.D} D</em></a>`
        : '';
    };
  return `<section class="card pn"><div class="hq hqc">${bx(
    `<a href="${endereco('jogos', z)}">Retrospecto, ${plural(o.J, 'jogo', 'jogos')}</a>`,
    `<div class="hr3">${[
      ['V', 'vitória'],
      ['E', 'empate'],
      ['D', 'derrota'],
    ]
      .map(([k, t]) => lk({ s: k }, o[k], o[k] == 1 ? t : t + 's'))
      .join('')}</div>${barraDeResultados(o, 0)}`,
    '',
    'lg2x',
  )}${bx('Gols', `<div class="hr3 d2">${lk({ g: 'Gols pró' }, o.gp, o.gp == 1 ? 'feito' : 'feitos')}${lk({ g: 'Gols contra' }, o.gc, o.gc == 1 ? 'sofrido' : 'sofridos')}</div>`)}${bx('Aproveitamento', `<b class="xl">${o.ap}</b>`)}${filtros.t ? '' : filtros.n ? (mi.n > 1 ? bx('Maior invencibilidade', `<b>${mi.n} jogos</b>`, `${linkDaData(mi.a)} a ${linkDaData(mi.b)}`) : '') : n > 1 ? bx(sv ? 'Sem vencer' : 'Sem perder', `<b>${n} jogos</b>`, u ? `desde <a href="#${enderecoDoJogo(u)}">${dataCompleta(u.d)}</a>` : 'desde 2006') : ''}${ex}${filtros.m ? '' : md('Casa', 'Em casa') + md('Fora', 'Fora')}${p ? bx('Próximo jogo', `<b><a href="#${enderecoDoJogo(p)}">${provisorio(p.j, diaMes(p.d))}</a></b>`, (filtros.a ? `${esc(p.c)}, ${esc(p.rd)}` : `${confronto(p)}${filtros.c ? '' : ', ' + esc(p.c)}`) + (p.j ? '. ' + provisorio(1, 'Dia a confirmar') : ''), 'cp c-' + slug(p.c)) : ''}</div></section>`;
}
export function avisoMesmoLugar() {
  const p = filtros.e && (estadiosJuntos[filtros.e] || estadiosNoMesmoLugar.find(p => p.includes(filtros.e)));
  if (!p) return '';
  const l = x => `<a href="${comFiltro('e', x)}">${esc(x)}</a>`;
  return `<p class="mut mesmoe">${estadiosJuntos[filtros.e] ? `Dois estádios no mesmo lugar: ${l(p[0])} e ${l(p[1])}.` : `No mesmo lugar: ${l(p.find(x => x != filtros.e))}. ${`<a href="${comFiltro('e', p.join(' e '))}">Ver os dois juntos</a>`}.`}</p>`;
}
export const tabelaDeSequencias = (q, viva) =>
  tabela(
    '<div class="t rs3 h"><span></span><span>Jogos</span><span>Do primeiro ao último</span></div>',
    TIPOS_DE_SEQUENCIA.map(([n, f]) => {
      const m = maiorSequencia(q, f);
      return m.n
        ? `<div class="t rs3"><b>${n}</b><span>${m.n}</span><span>${m.n > 1 ? linkDaData(m.a) + ' a ' + linkDaData(m.b) : linkDaData(m.b)}${viva && m.b == q.at(-1) ? ' <em>em andamento</em>' : m.x > 1 ? ` <em>(última de ${m.x})</em>` : ''}</span></div>`
        : '';
    }).join(''),
  );
export const posicoesNaRodada = n => {
  const x = classificacao.filter(p => p.r == n).sort((a, b) => b.t - a.t),
    b = x.reduce((a, c) => (c.pos < a.pos ? c : a));
  return `<section class="card"><h2>${n == 38 ? 'Posição final' : 'Posição na ' + n + 'ª rodada'}, ano a ano</h2><div class="pz">${x.map(p => `<a class="${p.pos <= 4 ? 'g4' : p.pos >= 17 ? 'z4' : ''}" href="${endereco('', { t: p.t, c: 'Brasileirão' })}"><span>${p.t}</span><b>${p.pos}º</b><em>${p.pts} pts</em></a>`).join('')}</div><p class="vl lgd"><span><i class="g4i"></i>G-4</span><span><i class="z4i"></i>Rebaixamento</span><span class="mut">Melhor: ${b.pos}º em ${b.t}</span></p></section>`;
};
export const barraDeResultados = (o, b) =>
  o.J
    ? `<div class="vb" role="img" aria-label="${o.V} vitórias, ${o.E} empates e ${o.D} derrotas">${[
        ['bv', o.V],
        ['be', o.E],
        ['bd', o.D],
      ]
        .filter(x => x[1])
        .map(([k, v]) => `<i class="${k}" style="flex:${v}"></i>`)
        .join('')}</div>${
        b === 0
          ? ''
          : `<div class="vl">${[
              ['V', 'bv', o.V == 1 ? 'vitória' : 'vitórias', o.V],
              ['E', 'be', o.E == 1 ? 'empate' : 'empates', o.E],
              ['D', 'bd', o.D == 1 ? 'derrota' : 'derrotas', o.D],
            ]
              .map(
                ([k, c, n, v]) =>
                  `<${v ? `a href="${endereco('jogos', { ...(b || filtros), s: k })}"` : 'span'}><i class="${c}"></i><b>${v}</b> ${n}, ${porcento(v, o.J)}</${v ? 'a' : 'span'}>`,
              )
              .join('')}</div>`
      }`
    : '';
export const campanhaHtml = (c, t) => {
  const x = campanha(c, t);
  return x.k == 'T'
    ? `<span class="tf">${trofeu()}</span> ${x.l}`
    : rodadaComCurta(x.l)
        .replace('Primeira fase', '<span class="ln">Primeira fase</span><span class="sh">1ª fase</span>')
        .replace('Vice-campeão', '<span class="ln">Vice-campeão</span><span class="sh">Vice</span>');
};
export const tabelaDeEdicoes = c =>
  tabela(
    `<div class="t edt h"><span>Ano</span><span>Campanha</span><span>J</span><span>V</span><span>E</span><span>D</span><span class="gx">GP</span><span class="gx">GC</span><span>Aprov.</span></div>`,
    anosDisputados(c)
      .map(t => {
        const o = somar(realizados.filter(j => j.c == c && j.t == t)),
          f = { c, t };
        return `<div class="t edt"><a class="k" href="${endereco('', f)}">${t}</a><span title="${campanha(c, t).l}">${campanhaHtml(c, t)}</span>${numeroComLink(o.J, f)}${['V', 'E', 'D'].map(q => numeroComLink(o[q], { ...f, s: q })).join('')}${[
          ['Gols pró', o.gp],
          ['Gols contra', o.gc],
        ]
          .map(([g, v]) =>
            v ? `<a class="n gx" href="${endereco('jogos', { ...f, g })}">${v}</a>` : '<span class="gx">0</span>',
          )
          .join('')}<span>${o.ap}</span></div>`;
      })
      .join(''),
  );
