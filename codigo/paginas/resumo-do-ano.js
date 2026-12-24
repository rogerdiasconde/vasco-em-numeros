import { aindaPodeAcontecer, campeonatoInteiro, recordeSemFolga, sequenciasSemFolga } from '../calculos/agenda.js';
import { somar } from '../calculos/retrospecto.js';
import { CAMPEONATOS, jogos, pausas, previstos } from '../nucleo/dados.js';
import { dataCompleta, diaMes, diasEntre, hoje, MESES, paraIso, somarDias } from '../nucleo/datas.js';
import { endereco, enderecoDoJogo, jogoDoEndereco } from '../nucleo/endereco.js';
import { confronto, nomeDaRodada } from '../nucleo/jogo.js';
import { $, esc, plural, slug } from '../nucleo/textos.js';
import { barraDeResultados, campanhaHtml } from '../pecas/blocos.js';
import { provisorio } from '../pecas/linhas.js';

export function resumoDoAno(y) {
  const h = hoje(),
    G = jogos.filter(j => j.t == y),
    pv = campeonatoInteiro ? previstos.filter(p => p.t == y && p.d >= h && aindaPodeAcontecer(p)) : [];
  if (G.length < 3) return '';
  const a0 = y + '-01-01',
    ul = [...G, ...pv]
      .map(j => j.d)
      .sort()
      .at(-1),
    z = ul > y + '-12-31' ? ul.slice(0, 7) : y + '-12',
    nM = (+z.slice(0, 4) - y) * 12 + +z.slice(5),
    zf = paraIso(new Date(y, nM, 0)),
    T = diasEntre(a0, zf) + 1,
    X = d => ((diasEntre(a0, d) / T) * 100).toFixed(2),
    W = (a, b) => (((diasEntre(a, b) + 1) / T) * 100).toFixed(2),
    ok = G.filter(j => j.s);
  const S = sequenciasSemFolga([...G, ...pv].map(j => j.d)),
    mx = Math.max(...S.map(s => s.n)),
    M = S.find(s => s.n == mx),
    lv = S.slice(1).filter(s => s.g).length,
    pl0 = S.some(s => s.b >= h) && S.find((s, i) => i && s.a > h && s.g),
    R0 = recordeSemFolga();
  const tc = [];
  ok.forEach(j => {
    if (!j.n) return;
    const u = tc.at(-1);
    if (u && u.n == j.n) {
      u.b = j.d;
      u.q.push(j);
    } else tc.push({ n: j.n, a: j.d, b: j.d, q: [j] });
  });
  const TN = [...new Set(tc.map(x => x.n))];
  tc.forEach((x, i) => {
    x.k = 't' + (TN.indexOf(x.n) % 7);
    x.z = tc[i + 1] ? somarDias(tc[i + 1].a, -1) : G.some(j => !j.s) && h <= zf ? h : x.b;
  });
  const pa =
      tc
        .map(
          x =>
            `<i class="yk ${x.k}" data-n="${esc(x.n)}" data-q="${diaMes(x.a)} a ${diaMes(x.b)}" style="left:${X(x.a)}%;width:${W(x.a, x.z)}%"></i>`,
        )
        .join('') +
      pausas
        .filter(p => p.inicio.slice(0, 4) == y && p.tipo != 'parada')
        .map(
          p =>
            `<i class="yp" style="left:${X(p.inicio)}%;width:${W(p.inicio, p.fim)}%" title="${p.nome}, ${diaMes(p.inicio)} a ${diaMes(p.fim)}"></i>`,
        )
        .join('') +
      (h >= a0 && h <= zf ? `<i class="yh" style="left:${X(h)}%"></i>` : ''),
    tk = (x, c = '') => `<div class="yt ${c}">${pa}${x}</div>`,
    gr = Array.from(
      { length: nM - 1 },
      (_, i) => `<i class="ym" style="left:${X(paraIso(new Date(y, i + 1, 1)))}%"></i>`,
    ).join(''),
    row = (a, t, c = '') => `<div class="yr ${c}">${a}${tk(gr + t)}</div>`,
    wt = (innerWidth > 800 ? Math.min(innerWidth, 1160) - 32 - 140 : innerWidth - 32) / 100;
  let cd = '';
  const ms = `<div class="yr yx"><span></span><div class="yt">${Array.from({ length: nM }, (_, i) => `<span style="left:${X(paraIso(new Date(y, i, 1)))}%"><span class="ln">${MESES[i % 12].slice(0, 3)}</span><span class="sh">${MESES[i % 12][0]}</span></span>`).join('')}</div></div>`;
  const cs = CAMPEONATOS.filter(c => G.some(j => j.c == c) || previstos.some(p => p.t == y && p.c == c))
    .map(c => {
      const g = G.filter(j => j.c == c),
        f = g.filter(j => j.s),
        px = g.find(j => !j.s),
        ab = px || previstos.some(p => p.t == y && p.c == c && p.d >= h && aindaPodeAcontecer(p)),
        pc = pv.filter(p => p.c == c),
        q0 = previstos.find(p => p.t == y && p.c == c && p.d >= h && aindaPodeAcontecer(p));
      const L0 = endereco('', { c, t: y }),
        o = somar(f);
      cd +=
        `<a class="qd" href="${L0}"><span>${esc(c)}</span>${ab ? (f.length ? `<b>Em disputa</b><em>${px ? 'próximo em ' + provisorio(px.j, diaMes(px.d)) : 'em andamento'}</em>` : (x => `<b>${provisorio(x.pj || x.j, diaMes(x.d))}</b><em>${x.pj || x.j ? 'estreia, ' + provisorio(1, 'data prevista') : 'data da estreia'}</em>`)(g[0] || q0)) : `<b>${campanhaHtml(c, y)}</b><em>terminou em ${diaMes(f.at(-1).d)}</em>`}${o.J ? barraDeResultados(o, 0) + `<em>${plural(o.J, 'jogo', 'jogos')}, ${o.V} V, ${o.E} E, ${o.D} D</em>` : ''}</a>`.replace(
          'class="qd"',
          `class="qd c-${slug(c)}"`,
        );
      return row(
        `<a class="k" href="${L0}">${esc(c)}</a>`,
        g
          .map(
            j =>
              `<a tabindex="-1" class="yg ${j.s || 'F'}" style="left:${X(j.d)}%" href="#${enderecoDoJogo(j)}" data-t="${dataCompleta(j.d)}, ${esc(nomeDaRodada(j.f))}" aria-label="${dataCompleta(j.d)}, ${esc(j.a)}, ${esc(nomeDaRodada(j.f))}"></a>`,
          )
          .join('') +
          pc
            .map(
              p =>
                `<i class="yg P" style="left:${X(p.d)}%" data-t="${dataCompleta(p.d)}, ${esc(p.f)}" data-p="Data prevista"></i>`,
            )
            .join(''),
        'yj',
      );
    })
    .join('');
  const tq = tc
    .map(x => {
      const o = somar(x.q);
      return `<a class="qd tc ${x.k}" data-tn="${esc(x.n)}" href="${endereco('', { n: x.n, t: y })}"><b>${esc(x.n)}</b><em>${diaMes(x.a) == diaMes(x.b) ? diaMes(x.a) : diaMes(x.a) + ' a ' + diaMes(x.b)}</em><em>${plural(o.J, 'jogo', 'jogos')}, ${o.ap}</em></a>`;
    })
    .join('');
  const rt = row(
    '<span class="k">Jogos sem folga</span>',
    S.map(s => {
      const w = W(s.a, s.b);
      return `<i class="ys q${s.n == mx ? ' mx' : ''}" style="left:${X(s.a)}%;width:${w}%" title="${plural(s.n, 'jogo', 'jogos')}, ${diaMes(s.a)} a ${diaMes(s.b)}">${s.n > 1 && w * wt > 16 ? s.n : ''}</i>`;
    }).join(''),
  );
  const st = [
    [mx + ' jogos', 'maior sequência sem folga, ' + diaMes(M.a) + ' a ' + diaMes(M.b)],
    [lv, 'semanas livres no ano'],
    ...(pl0 ? [[diaMes(somarDias(pl0.p, 1)) + ' a ' + diaMes(somarDias(pl0.a, -1)), 'próxima semana livre']] : []),
    [R0.n + ' jogos', 'recorde desde 2006, em ' + R0.t],
  ]
    .map(([a, b]) => `<div class="qd tc"><b>${a}</b><em>${b}</em></div>`)
    .join('');
  return `<section class="card" id="ano"><h2>Resumo de ${y}</h2><div class="qs">${cd}</div><div class="ya">${ms}${tc.length ? `<div class="yr"><span></span>${tk('', 'yz')}</div>` : ''}${cs}${rt}<div class="tp" hidden></div></div>
 <p class="lg">${ok.length ? '<span><i class="yg V"></i>Vitória</span><span><i class="yg E"></i>Empate</span><span><i class="yg D"></i>Derrota</span>' : ''}${G.length > ok.length ? '<span><i class="yg F"></i>Por jogar</span>' : ''}${pv.length ? '<span><i class="yg P"></i>Data prevista</span>' : ''}${pa.includes('yp') ? '<span><i class="yp"></i>Pausa</span>' : ''}</p>
 ${tq ? `<h3 class="sub">Técnicos</h3><div class="qs">${tq}</div>` : ''}<h3 class="sub">Ritmo de jogos</h3><div class="qs">${st}</div>
 <details class="cc"><summary>Como contamos o ritmo</summary><p class="mut">Uma sequência junta jogos no meio e no fim de semana, sem folga. A semana é livre quando o Vasco joga no meio de semana e só volta no outro meio de semana, ou joga no fim de semana e só volta no outro. ${campeonatoInteiro ? 'Conta também as datas previstas.' : ''}</p></details></section>`;
}
function mostrarDicaDoAno(e) {
  const A = $('#ano .ya'),
    tp = A?.querySelector('.tp');
  if (!A) return;
  const r = e.target.closest?.('.yj .yt');
  if (!r) {
    if (!e.target.closest?.('#ano .tp')) tp.hidden = true;
    return;
  }
  const m = [...r.querySelectorAll('.yg')]
    .map(g => ({ g, d: Math.abs(g.getBoundingClientRect().left + 3 - e.clientX) }))
    .sort((a, b) => a.d - b.d)[0];
  if (!m || m.d > 14) {
    const y = [...r.querySelectorAll('.yk')].find(k => {
      const b = k.getBoundingClientRect();
      return e.clientX >= b.left && e.clientX <= b.right;
    });
    if (!y) {
      tp.hidden = true;
      return;
    }
    const R = A.getBoundingClientRect(),
      q = r.getBoundingClientRect();
    tp.innerHTML = `<b>${esc(y.dataset.n)}</b><br>${y.dataset.q}`;
    tp.hidden = false;
    tp.style.top = q.bottom - R.top - 4 + 'px';
    tp.style.left = Math.max(0, Math.min(R.width - tp.offsetWidth, e.clientX - R.left - tp.offsetWidth / 2)) + 'px';
    return;
  }
  const j = jogoDoEndereco(m.g.getAttribute('href')),
    R = A.getBoundingClientRect(),
    q = m.g.getBoundingClientRect();
  tp.innerHTML =
    (j ? `<a href="#${enderecoDoJogo(j)}"><b>${confronto(j)}</b></a>` : `<b>${m.g.dataset.p}</b>`) +
    `<br>${m.g.dataset.t}${j && j.n ? '<br>' + esc(j.n) : ''}`;
  tp.hidden = false;
  tp.style.top = q.bottom - R.top + 4 + 'px';
  tp.style.left = Math.max(0, Math.min(R.width - tp.offsetWidth, q.left - R.left - tp.offsetWidth / 2)) + 'px';
}
document.addEventListener('pointermove', e => {
  if (e.pointerType == 'mouse') mostrarDicaDoAno(e);
});
document.addEventListener('pointerover', e => {
  const c = e.pointerType == 'mouse' && e.target.closest?.('#ano [data-tn]'),
    A = $('#ano .ya');
  if (!A) return;
  A.classList.toggle('foco', !!c);
  A.querySelectorAll('.yk').forEach(k => k.classList.toggle('on', !!c && k.dataset.n == c.dataset.tn));
});
document.addEventListener('pointerdown', mostrarDicaDoAno);
