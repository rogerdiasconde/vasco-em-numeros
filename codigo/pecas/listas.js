import { campanha } from '../calculos/campanha.js';
import { ESTADOS, jogos, lugarDoTime, lugarPorExtenso, marcados, nomesDeBusca, realizados } from '../nucleo/dados.js';
import { atende, endereco, filtros, LISTAS, pagina, rotulo, tela } from '../nucleo/endereco.js';
import { trofeu } from '../nucleo/jogo.js';
import { $, esc, plural, simplificar } from '../nucleo/textos.js';
import { nomeComCurto, numeroComLink, tabela } from './linhas.js';

const campanhaCurta = x =>
  x.k == 'T'
    ? `<span class="tf">${trofeu()}</span>`
    : x.l
        .replace(' lugar', '')
        .replace(/ de final$/, '')
        .replace(/^(Semifinal|Final) da Taça /, 'T. ')
        .replace('Semifinal', 'Semi')
        .replace('Vice-campeão', 'Vice')
        .replace('Primeira fase', '1ª fase')
        .replace('Fase de grupos', 'Grupos')
        .replace('Guanabara', 'Guan<span class="gl">abara</span><span class="gs">.</span>');
const CAMPEONATOS_DO_ANO = ['Brasileirão', 'Copa do Brasil', 'Sul-Americana', 'Carioca'];
const mostraCampanhas = k => k == 't' && !Object.keys(filtros).length;
const campanhasDoAno = t =>
  CAMPEONATOS_DO_ANO.map((c, i) => {
    const x = realizados.some(j => j.t == t && j.c == c) && campanha(c, t),
      a = marcados.some(j => j.t == t && j.c == c);
    return x
      ? `<a class="cp4" href="${endereco('', { t, c })}" title="${esc(c)} de ${t}: ${a ? 'em disputa' : x.l}"><small>${['Bras.', 'C. Br.', 'Sul-A.', 'Car.'][i]}</small><span class="g">${a ? '–' : campanhaCurta(x)}</span></a>`
      : '<span class="cp4 nd">–</span>';
  }).join('');
const linhaDaLista = (k, x) => {
  const B = { ...filtros };
  if (k == 'a') delete B.u;
  const f = { ...B, [k]: x.v },
    z = { ...f };
  delete z.s;
  const X4 = mostraCampanhas(k) && pagina == 'temporadas';
  return `<div class="t gr${X4 ? ' g9' : ''}"><a class="k" href="${endereco('', f)}" title="${esc(rotulo(k, x.v))}">${k == 'a' && pagina == 'adversarios' ? `<span class="nmo">${nomeComCurto(x.v)}</span><small class="og" title="${esc(lugarPorExtenso(x.v))}">${esc(lugarDoTime[x.v] || '')}</small>` : nomeComCurto(rotulo(k, x.v))}</a>${numeroComLink(x.J, f)}${['V', 'E', 'D'].map(q => numeroComLink(x[q], { ...z, s: q })).join('')}<span>${x.ap}</span>${X4 ? campanhasDoAno(x.v) : ''}</div>`;
};
export const tabelaDaLista = (k, x, c) => {
  return x.length
    ? tabela(
        '<div class="t gr h"><span></span><span title="Jogos">J</span><span title="Vitórias">V</span><span title="Empates">E</span><span title="Derrotas">D</span><span title="Aproveitamento">Aprov.</span></div>',
        x.map(i => linhaDaLista(k, i)).join(''),
        c,
      ).replace(c ? /<div class="t gr h">.*?<\/div>/ : /^$/, c ? cabecalhoDaLista(k) : '')
    : '';
};
let ordem = {};
export function ordenarPor(sk, i) {
  const o = ordem[sk] || [sk == 't' ? 0 : 1, -1];
  ordem[sk] = o[0] == i ? [i, -o[1]] : [i, i ? -1 : 1];
}
const cabecalhoDaLista = k => {
  const o = ordem[k] || [k == 't' ? 0 : 1, -1];
  return `<div class="t gr h${mostraCampanhas(k) ? ' g9' : ''}">${[
    ['Nome', 'Nome'],
    ['J', 'Jogos'],
    ['V', 'Vitórias'],
    ['E', 'Empates'],
    ['D', 'Derrotas'],
    ['Aprov.', 'Aproveitamento'],
  ]
    .map(
      ([a, t], i) =>
        `<button class="so" data-so="${i}" data-sk="${k}" title="Ordenar por ${t.toLowerCase()}" aria-label="Ordenar por ${t.toLowerCase()}" ${o[0] == i ? `aria-current="true"` : ''}>${i ? a : k == 't' ? 'Ano' : a}${o[0] == i ? `<i>${o[1] < 0 ? '▾' : '▴'}</i>` : ''}</button>`,
    )
    .join('')}${mostraCampanhas(k) ? CAMPEONATOS_DO_ANO.map(c => `<span class="cp4">${c}</span>`).join('') : ''}</div>`;
};
export function ordenarLista() {
  const t = $('#m .full');
  if (!t) return;
  const k = t.querySelector('.so')?.dataset.sk,
    o = ordem[k];
  if (o) {
    const R = [...t.querySelectorAll('.gr:not(.h)')],
      n = (r, i) => parseFloat(r.children[i].textContent.replace(',', '.')) || 0;
    R.sort((a, b) =>
      o[0]
        ? (n(a, o[0]) - n(b, o[0])) * o[1] || n(b, 1) - n(a, 1)
        : a.children[0].textContent.localeCompare(b.children[0].textContent, 'pt') * -o[1],
    );
    const p = R[0]?.parentNode;
    R.forEach(r => p.append(r));
  }
  limitarLista();
}
export function limitarLista() {
  const R = [...document.querySelectorAll('#m .full .gr:not(.h)')],
    c = R.length > 60 && !tela.listaInteira && !$('#bs')?.value;
  R.forEach((r, i) => {
    if (!$('#bs')?.value) r.hidden = c && i >= 40;
  });
  const b = $('#td');
  if (b) b.hidden = !c;
  somarLista();
}
export const escolhaDeLugar = () => {
  const f = { ...filtros };
  delete f.u;
  const m = {};
  jogos.forEach(j => {
    if (j.s && atende(j, f)) (m[j.u] = m[j.u] || new Set()).add(j.a);
  });
  const o = (t, x) =>
      x.length
        ? `<optgroup label="${t}">${x
            .sort((a, b) => rotulo('u', a).localeCompare(rotulo('u', b), 'pt'))
            .map(
              v =>
                `<option value="${esc(v)}" ${filtros.u == v ? 'selected' : ''}>${ESTADOS[v] ? esc(ESTADOS[v]) + ', ' + v : esc(v)} (${m[v].size})</option>`,
            )
            .join('')}</optgroup>`
        : '',
    K = Object.keys(m);
  return `<select id="su" aria-label="Estado ou país"><option value="">Estado ou país</option>${o(
    'Estados',
    K.filter(v => ESTADOS[v]),
  )}${o(
    'Países',
    K.filter(v => !ESTADOS[v]),
  )}</select>`;
};
// total do que está na lista: acompanha o estado escolhido e a busca
function somarLista() {
  const t = $('#m .full'),
    p = t?.querySelector('.tot');
  if (!p) return;
  const q = $('#bs')?.value,
    R = [...t.querySelectorAll('.gr:not(.h)')].filter(r => !q || !r.hidden),
    s = [1, 2, 3, 4].map(i => R.reduce((a, r) => a + +r.children[i].textContent, 0)),
    L = (v, f) =>
      v && !q ? `<a class="n" href="${endereco('jogos', { ...filtros, ...f })}">${v}</a>` : `<span>${v}</span>`;
  p.innerHTML = `<span class="tl">${q || !filtros.u ? 'Total' : `<a class="n" href="${endereco('', filtros)}">Total</a>`} <small>${plural(R.length, 'time', 'times')}</small></span>${L(s[0])}${L(s[1], { s: 'V' })}${L(s[2], { s: 'E' })}${L(s[3], { s: 'D' })}<span>${s[0] ? (((3 * s[1] + s[2]) / (3 * s[0])) * 100).toFixed(1).replace('.', ',') + '%' : '–'}</span>`;
  p.hidden = !R.length;
  p.parentNode.append(p);
}
export function filtrarLista() {
  const i = $('#bs');
  if (!i) return;
  const q = simplificar(i.value),
    R = [...document.querySelectorAll('#m .full .gr:not(.h)')],
    A = nomesDeBusca[LISTAS[pagina]] || {},
    av = [];
  let n = 0;
  R.forEach(r => {
    const e = r.querySelector('.k'),
      v = e.title || e.textContent.trim(),
      d =
        (' ' + simplificar(v)).includes(' ' + q) ||
        simplificar((e.querySelector('.nmo') || e).textContent).includes(q) ||
        (LISTAS[pagina] == 'a' &&
          q &&
          (simplificar(lugarDoTime[v] || '') == q ||
            (q.length > 2 && !ESTADOS[lugarDoTime[v]] && simplificar(lugarDoTime[v] || '').startsWith(q)))),
      x =
        q.length > 2 &&
        !simplificar(v).includes(q) &&
        (A[v] || []).find(z => (' ' + simplificar(z.nome)).includes(' ' + q));
    if (x) av.push([x.nome, v, x.antigo]);
    r.hidden = !(d || x);
    n += !r.hidden;
  });
  $('#bn').innerHTML = q
    ? n
      ? plural(n, 'encontrado', 'encontrados')
      : 'Nenhum encontrado. Confira o nome.'
    : R.length + ' no total';
  limitarLista();
  $('#ba').innerHTML = av
    .slice(0, 4)
    .map(([o, v, t]) => `<b>${esc(o)}</b> ${t ? 'é o nome antigo de' : 'é outro nome de'} <b>${esc(v)}</b>.`)
    .join('<br>');
  try {
    history.replaceState({ ...history.state, q: i.value }, '');
  } catch (e) {}
}
export const abrirSugestoes = ab => {
  const b = $('#bl'),
    i = $('#bs');
  if (!b) return;
  if (ab) {
    const R = [...document.querySelectorAll('#m .full .gr:not(.h,.tot)')]
      .filter(r => !i.value || !r.hidden)
      .map(r => {
        const e = r.querySelector('.k'),
          j = r.children[1];
        return [
          e.title || e.querySelector('.nmo')?.textContent.trim() || e.textContent.trim(),
          e.getAttribute('href'),
          j.textContent.trim(),
        ];
      })
      .sort((x, y) => x[0].localeCompare(y[0], 'pt'));
    b.innerHTML = R.map(
      x =>
        `<a role="option" aria-selected="false" tabindex="-1" href="${x[1]}"><span>${esc(x[0])}</span><em>${x[2]} ${x[2] == '1' ? 'jogo' : 'jogos'}</em></a>`,
    ).join('');
    b.style.left = i.offsetLeft + 'px';
    b.style.width = (innerWidth < 701 ? i.parentElement.clientWidth : i.offsetWidth) + 'px';
    b.scrollTop = 0;
    ab = R.length > 0;
  }
  b.hidden = !ab;
  i.setAttribute('aria-expanded', String(ab));
  if (ab && innerWidth < 701) i.scrollIntoView({ block: 'start', behavior: 'instant' });
};
