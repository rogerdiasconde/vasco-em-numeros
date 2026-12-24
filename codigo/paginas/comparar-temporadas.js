import { naRodada } from '../calculos/campanha.js';
import { cortarPeriodo, diaNaTemporada, emAndamento } from '../calculos/periodos.js';
import { pontos, somar } from '../calculos/retrospecto.js';
import { CAMPEONATOS, posicaoNaSerieB, realizados } from '../nucleo/dados.js';
import { diaMes, hoje, MESES } from '../nucleo/datas.js';
import { atende, endereco, filtros } from '../nucleo/endereco.js';
import { placar } from '../nucleo/jogo.js';
import { $, plural } from '../nucleo/textos.js';
import { tabela } from '../pecas/linhas.js';

// ---- comparar temporadas
let temporadaA = '';
let temporadaB = '';
let campeonatoComparado = '';
let periodoComparado = null;
let comparacao = null;
export function escolherComparacao(id, v) {
  if (id == 'cta') temporadaA = v;
  if (id == 'ctb') temporadaB = v;
  if (id == 'ctc') campeonatoComparado = v;
  if (id == 'ctp') periodoComparado = v;
}
export function compararTemporadas(fx) {
  const f = { ...filtros };
  delete f.t;
  const B0 = realizados.filter(j => atende(j, f)),
    Y = [...new Set(B0.map(j => j.t))].sort((a, b) => b - a);
  if (Y.length < 2 || (fx && !Y.includes(fx))) return '';
  const A = fx || (Y.includes(temporadaA) ? temporadaA : Y[0]),
    B = Y.includes(temporadaB) && temporadaB != A ? temporadaB : Y[Y.indexOf(A) + 1] || Y[Y.indexOf(A) - 1],
    cs = filtros.c ? [] : CAMPEONATOS.filter(c => B0.some(j => j.c == c && (j.t == A || j.t == B))),
    cc = filtros.c || (cs.includes(campeonatoComparado) ? campeonatoComparado : ''),
    PC = cc == 'Brasileirão' || cc == 'Série B',
    Bc = cc ? B0.filter(j => j.c == cc) : B0,
    qa0 = Bc.filter(j => j.t == A),
    qb0 = Bc.filter(j => j.t == B),
    ec = [A, B].find(emAndamento);
  cortarPeriodo.h = ec ? diaNaTemporada({ t: ec, d: hoje() }) : '';
  const mx = Math.max(qa0.length, qb0.length),
    np = [5, 10, 20, 30, 40, 50, 60].filter(n => n < mx),
    P =
      periodoComparado === null ||
      (periodoComparado == 'd' && !ec) ||
      (periodoComparado[0] == 'n' && !np.includes(+periodoComparado.slice(1)))
        ? ec
          ? 'd'
          : ''
        : periodoComparado,
    qa = cortarPeriodo(qa0, P),
    qb = cortarPeriodo(qb0, P),
    a = somar(qa),
    b = somar(qb),
    ft = x => ({ ...f, ...(cc ? { c: cc } : {}), t: x });
  comparacao = { A, B, qa, qb, PC };
  const per = [['', 'Ano inteiro'], ...(ec ? [['d', 'Até a mesma data, ' + diaMes(hoje())]] : [])],
    op = (v, t) => `<option value="${v}" ${v == P ? 'selected' : ''}>${t}</option>`,
    si = (id, v, no, l) =>
      `<select id="${id}" aria-label="${l}">${Y.filter(y => y != no)
        .map(y => `<option ${y == v ? 'selected' : ''}>${y}</option>`)
        .join('')}</select>`;
  const lk = (o, x, k, y) =>
      !P && o[x] ? `<a class="n" href="${endereco('jogos', { ...ft(y), ...k })}">${o[x]}</a>` : `<span>${o[x]}</span>`,
    df = (x, y, u = '') => {
      const d = Math.round((x - y) * 10) / 10;
      return `<span class="mut">${d > 0 ? '+' : d < 0 ? '−' : ''}${d ? String(Math.abs(d)).replace('.', ',') + u : 'igual'}</span>`;
    },
    apn = o => (o.J ? (pontos(o) / (3 * o.J)) * 100 : 0);
  const L0 = [
      ['Jogos', 'J', {}],
      ['Vitórias', 'V', { s: 'V' }],
      ['Empates', 'E', { s: 'E' }],
      ['Derrotas', 'D', { s: 'D' }],
      ['Gols feitos', 'gp', { g: 'Gols pró' }],
      ['Gols sofridos', 'gc', { g: 'Gols contra' }],
    ],
    d = pontos(a) - pontos(b);
  return `<section class="card" id="s-ct"><h2>Comparar temporadas</h2><div class="ctl cmpt">${fx ? `<b>${A}</b>` : si('cta', A, '', 'Primeira temporada')}<span>com</span>${si('ctb', B, A, 'Temporada para comparar')}${cs.length > 1 ? `<select id="ctc" aria-label="Campeonato"><option value="">Todos os campeonatos</option>${cs.map(c => `<option ${c == cc ? 'selected' : ''}>${c}</option>`).join('')}</select>` : ''}<select id="ctp" aria-label="Período">${per.map(x => op(...x)).join('')}<optgroup label="Mesma altura do ano">${[2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(m => op('m' + String(m).padStart(2, '0'), 'Até o fim de ' + MESES[m - 1].toLowerCase())).join('')}</optgroup><optgroup label="Mesmo número de jogos">${np.map(n => op('n' + n, 'Primeiros ' + n + ' jogos')).join('')}</optgroup></select></div>
 <p class="cmpr"><b>${!a.J || !b.J ? `O Vasco não teve jogos em ${[!a.J && A, !b.J && B].filter(Boolean).join(' e ')} com esta escolha.` : PC ? `${A} fez ${plural(pontos(a), 'ponto', 'pontos')}${d ? `, ${Math.abs(d)} a ${d > 0 ? 'mais' : 'menos'} que ${B}` : `, o mesmo que ${B}`}.` : ''}</b></p>
 <div class="cg"><div>${tabela(`<div class="t ct h"><span></span><span>${A}</span><span>${B}</span><span>Diferença</span></div>`, (PC ? `<div class="t ct"><b>Pontos</b><span>${pontos(a)}</span><span>${pontos(b)}</span>${df(pontos(a), pontos(b))}</div>` + (!P && a.J && b.J && Object.keys(f).every(k => k == 'c') ? (x => `<div class="t ct"><b>Posição final</b><span>${x(A)}º</span><span>${x(B)}º</span><span></span></div>`)(t => (cc == 'Série B' ? posicaoNaSerieB[t] : naRodada(t, 38)?.pos)) : '') : '') + L0.map(([n, x, k]) => `<div class="t ct"><b>${n}</b>${lk(a, x, k, A)}${lk(b, x, k, B)}${df(a[x], b[x])}</div>`).join('') + `<div class="t ct"><b>Aproveitamento</b><span>${a.ap}</span><span>${b.ap}</span>${df(apn(a), apn(b))}</div>`)}</div>
 ${a.J + b.J > 2 ? `<div><h3 class="sub">${PC ? 'Pontos somados' : 'Vitórias somadas'}, jogo a jogo</h3><div class="vl lgd"><span><i style="background:var(--s1)"></i>${A}</span><span><i style="background:var(--s2)"></i>${B}</span></div><div class="gf" id="g6"></div></div>` : ''}</div></section>`;
}
export function desenharComparacao() {
  const e = $('#g6');
  if (!e || !comparacao) return;
  const { A, B, qa, qb, PC } = comparacao,
    ac = q => {
      let n = 0;
      return q.map(j => (n += j.s == 'V' ? (PC ? 3 : 1) : j.s == 'E' && PC ? 1 : 0));
    },
    a = ac(qa),
    b = ac(qb),
    N = Math.max(a.length, b.length),
    W = e.clientWidth,
    H = 280,
    l = 32,
    r = 42,
    t = 20,
    bt = 36,
    M0 = Math.max(1, a.at(-1) || 0, b.at(-1) || 0),
    p = [1, 2, 5, 10, 20, 25, 50].find(p => M0 / p <= 5) || 50,
    M = Math.ceil(M0 / p) * p,
    x = n => l + (W - l - r) * (N > 1 ? (n - 1) / (N - 1) : 0.5),
    y = v => H - bt - (v * (H - bt - t)) / M,
    sx = N > 40 ? 10 : N > 12 ? 5 : 1;
  const li = (v, k) =>
    v.length
      ? `<path d="${v.map((z, i) => (i ? 'L' : 'M') + x(i + 1).toFixed(1) + ' ' + y(z).toFixed(1)).join('')}" fill="none" stroke="var(--s${k})" stroke-width="2.5" stroke-linejoin="round"/><circle cx="${x(v.length)}" cy="${y(v.at(-1))}" r="4.5" fill="var(--s${k})" stroke="var(--bg)" stroke-width="2"/>`
      : '';
  let ya = a.length ? y(a.at(-1)) : 0,
    yb = b.length ? y(b.at(-1)) : 0;
  if (a.length && b.length && Math.abs(ya - yb) < 14 && Math.abs(x(a.length) - x(b.length)) < 44) {
    const m = (ya + yb) / 2,
      s = ya <= yb ? -7 : 7;
    ya = m + s;
    yb = m - s;
  }
  e.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="${PC ? 'Pontos' : 'Vitórias'} a cada jogo em ${A} e em ${B}. Os totais estão na tabela."><text x="0" y="10">${PC ? 'Pontos' : 'Vitórias'}</text>${Array.from(
    { length: Math.round(M / p) + 1 },
    (_, i) => i * p,
  )
    .map(
      v =>
        `<line class="gl" x1="${l}" x2="${W - r}" y1="${y(v)}" y2="${y(v)}"/><text x="${l - 6}" y="${y(v) + 4}" text-anchor="end">${v}</text>`,
    )
    .join('')}${Array.from({ length: N }, (_, i) => i + 1)
    .filter(n => n == 1 || n % sx == 0)
    .map(n => `<text x="${x(n)}" y="${H - bt + 16}" text-anchor="middle">${n}</text>`)
    .join(
      '',
    )}<text x="${(l + W - r) / 2}" y="${H - 3}" text-anchor="middle">Jogos no ano</text><line class="rm" y1="${t}" y2="${H - bt}" visibility="hidden"/>${li(b, 2)}${li(a, 1)}${a.length ? `<text class="fo" x="${x(a.length) + 8}" y="${ya + 4}">${A}</text>` : ''}${b.length ? `<text class="fo" x="${x(b.length) + 8}" y="${yb + 4}">${B}</text>` : ''}</svg><div class="tp" hidden></div>`;
  const tp = e.querySelector('.tp'),
    cu = e.querySelector('.rm');
  e.onpointermove = e.onpointerdown = v => {
    const n = Math.max(
      1,
      Math.min(N, Math.round(((v.clientX - e.getBoundingClientRect().left - l) / (W - l - r)) * (N - 1)) + 1),
    );
    cu.setAttribute('x1', x(n));
    cu.setAttribute('x2', x(n));
    cu.setAttribute('visibility', 'visible');
    tp.hidden = false;
    tp.innerHTML =
      `<b>${n}º jogo</b>` +
      [
        [A, a, qa, 1],
        [B, b, qb, 2],
      ]
        .filter(z => z[1][n - 1] !== undefined)
        .map(
          z =>
            `<br><i style="background:var(--s${z[3]})"></i><b>${z[1][n - 1]}</b> ${PC ? 'pts' : 'vitórias'}, ${z[0]}, ${placar(z[2][n - 1])}`,
        )
        .join('');
    const X = x(n);
    tp.style.left = Math.max(0, Math.min(W - tp.offsetWidth, X + (X > W / 2 ? -tp.offsetWidth - 10 : 10))) + 'px';
  };
  e.onpointerleave = () => {
    tp.hidden = true;
    cu.setAttribute('visibility', 'hidden');
  };
}
export const mesmaDataDoAnoAnterior = t => {
  const q = realizados.filter(j => j.t == t),
    B = String(t - 1);
  if (!emAndamento(t)) return '';
  cortarPeriodo.h = diaNaTemporada({ t, d: hoje() });
  const b = somar(
      cortarPeriodo(
        realizados.filter(j => j.t == B),
        'd',
      ),
    ),
    a = somar(q);
  return b.J
    ? `<p class="hc">Na mesma data de ${B}: ${plural(b.V, 'vitória', 'vitórias')} em ${plural(b.J, 'jogo', 'jogos')}. Agora: ${a.V} em ${a.J}. <a href="${endereco('', { t })}">Comparar</a></p>`
    : '';
};
