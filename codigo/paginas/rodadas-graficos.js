import { mediaDeVaga, naRodada, temporadasNaSerieA } from '../calculos/campanha.js';
import { classificacao } from '../nucleo/dados.js';
import { endereco } from '../nucleo/endereco.js';
import { $, plural } from '../nucleo/textos.js';
import { corDaTemporada, medida, mostraFaixas, periodo, rodada } from './rodadas-escolhas.js';
import { eixoVertical, escala } from '../pecas/graficos.js';

// gráfico de linhas das rodadas, com zoom de A a B
let zoom = null;
let rodadaDoZoom = 0;
let emFoco = null;
export function verTudo() {
  zoom = null;
  desenharLinhas();
}
const intervalo = () => {
  if (rodadaDoZoom != rodada) {
    zoom = null;
    rodadaDoZoom = rodada;
  }
  return zoom || [1, rodada];
};
const mudarIntervalo = (a, b) => {
  const m = Math.min(rodada - 1, 5);
  let w = Math.max(m, Math.min(rodada - 1, Math.round(b - a)));
  a = Math.max(1, Math.min(rodada - w, Math.round(a)));
  zoom = w >= rodada - 1 ? null : [a, a + w];
  desenharLinhas();
};
export const aproximar = (f, c) => {
  const [a, b] = intervalo(),
    w = b - a;
  c = c ?? (a + b) / 2;
  let n = w * f;
  if (Math.round(n) == w) n = f < 1 ? w - 1 : w + 1;
  mudarIntervalo(c - ((c - a) * n) / w, c - ((c - a) * n) / w + n);
};
export function desenharLinhas() {
  const g1 = $('#g1');
  if (!g1) return;
  if (emFoco && !corDaTemporada[emFoco]) emFoco = null;
  const P = medida == 'pos',
    S = Object.keys(corDaTemporada).sort((a, b) => corDaTemporada[a] - corDaTemporada[b]),
    SD = emFoco ? [...S.filter(k => k != emFoco), emFoco] : S,
    fr = k => (emFoco && k != emFoco ? ' class="apg"' : ''),
    [A, B] = intervalo(),
    R = Array.from({ length: B - A + 1 }, (_, i) => A + i);
  const W = g1.clientWidth,
    l = 30,
    r = 44,
    t = 12,
    b = 26,
    ps = B > A ? (W - l - r) / (B - A) : W,
    H = W < 500 ? 292 : 340,
    mp = Math.max(0, ...S.map(k => naRodada(k, B).pts)),
    sp = mp > 30 ? 10 : 5,
    mx = P ? 20 : Math.max(sp, Math.ceil(mp / sp) * sp),
    x = n => (B > A ? l + (n - A) * ps : l + (W - l - r) / 2),
    y = v => (P ? t + ((v - 1) * (H - t - b - 8)) / 19 : H - b - (v * (H - t - b)) / mx),
    yt = P ? [1, 5, 10, 15, 20] : Array.from({ length: mx / sp + 1 }, (_, i) => i * sp);
  const rn = n => ps >= 17 || n == A || n == B || (n % 5 == 0 && (n - A) * ps >= 17 && (B - n) * ps >= 17);
  const en = S.map(k => ({ k, v: naRodada(k, B)[medida] }))
    .map(e => ({ ...e, y: y(e.v) }))
    .sort((a, b) => a.y - b.y);
  en.forEach((e, i) => {
    if (i && e.y - en[i - 1].y < 14) e.y = en[i - 1].y + 14;
  });
  const ex = en.length ? en.at(-1).y - (H - b + 2) : 0;
  if (ex > 0)
    for (let i = en.length - 1, z = H - b + 2; i >= 0; i--) {
      if (en[i].y > z) en[i].y = z;
      z = en[i].y - 14;
    }
  g1.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="${P ? 'Posição' : 'Pontos'} do Vasco da ${A}ª à ${B}ª rodada: ${S.join(', ')}. Os valores da rodada escolhida estão na tabela abaixo.">${
    P && mostraFaixas
      ? (() => {
          const a = mediaDeVaga('libertadores'),
            b = mediaDeVaga('sulAmericana'),
            z = (c, p, q) => `<rect class="${c}" x="${l}" y="${p}" width="${W - l - r}" height="${q - p}"/>`;
          return z('zl', y(1) - 6, y(a + 0.5)) + z('zs', y(a + 0.5), y(b + 0.5)) + z('zr', y(16.5), y(20) + 6);
        })()
      : ''
  }${
    P && mostraFaixas
      ? [
          ['Libertadores', y(mediaDeVaga('libertadores'))],
          ['Sul-Americana', y(mediaDeVaga('sulAmericana'))],
          ['Rebaixamento', y(18.7)],
        ]
          .map(([t, Y]) => `<text class="zt" x="${W - r - 12}" y="${Y + 3}" text-anchor="end">${t}</text>`)
          .join('')
      : ''
  }${yt.map(v => `<line class="gl" x1="${l}" x2="${W - r}" y1="${y(v)}" y2="${y(v)}"/><text x="${l - 6}" y="${y(v) + 4}" text-anchor="end">${v}${P ? 'º' : ''}</text>`).join('')}${R.map(n => `<line class="gl vt${rn(n) ? '' : ' vf'}" x1="${x(n)}" x2="${x(n)}" y1="${t - 6}" y2="${H - b + (rn(n) ? 4 : 0)}"/>${rn(n) ? `<text class="rn" x="${x(n)}" y="${H - 6}" text-anchor="middle">${n}</text>` : ''}`).join('')}<line class="rm" id="cur" y1="${t - 6}" y2="${H - b + 4}" visibility="hidden"/>${SD.map(k => `<g${fr(k)}><path d="${R.map((n, i) => (i ? 'L' : 'M') + x(n).toFixed(1) + ' ' + y(naRodada(k, n)[medida]).toFixed(1)).join('')}" fill="none" stroke="var(--s${corDaTemporada[k]})" stroke-width="${k == emFoco ? 3.5 : 2}" ${document.documentElement.classList.contains('dal') ? `stroke-dasharray="${['', '9 4', '', '2 4', '9 3 2 3', ''][corDaTemporada[k] - 1]}"` : ''} stroke-linejoin="round" stroke-linecap="round"/><circle cx="${x(B)}" cy="${y(naRodada(k, B)[medida])}" r="4.5" fill="var(--s${corDaTemporada[k]})" stroke="var(--card)" stroke-width="2"/></g>`).join('')}${en.map(e => `<text class="fo${emFoco && e.k != emFoco ? ' apg' : ''}" x="${W - r + 7}" y="${e.y + 4}">${e.k}</text>`).join('')}</svg><div class="tp" hidden></div>`;
  const zt = $('#zmt'),
    z = !!zoom;
  if (zt) zt.textContent = z ? `${A}ª à ${B}ª rodada` : 'Rodadas';
  if ($('#zm0')) $('#zm0').hidden = !z;
  const zb = v => $(`[data-zm="${v}"]`);
  if (zb(1)) {
    zb(1).disabled = B - A <= Math.min(rodada - 1, 5);
    zb(-1).disabled = !z;
  }
  const tp = g1.querySelector('.tp'),
    rx = e => A + (e.clientX - g1.getBoundingClientRect().left - l) / ps,
    some = () => {
      tp.hidden = true;
      $('#cur')?.setAttribute('visibility', 'hidden');
    };
  const dica = e => {
    if (!S.length) return;
    const n = B > A ? Math.max(A, Math.min(B, Math.round(rx(e)))) : A,
      cu = $('#cur');
    cu.setAttribute('x1', x(n));
    cu.setAttribute('x2', x(n));
    cu.setAttribute('visibility', 'visible');
    tp.hidden = false;
    tp.innerHTML =
      `<b>${n}ª rodada</b><br>` +
      S.slice()
        .sort((a, b) => (P ? naRodada(a, n).pos - naRodada(b, n).pos : naRodada(b, n).pts - naRodada(a, n).pts))
        .map(
          k =>
            `<i style="background:${corDaTemporada[k] == 6 ? '#8a8a8a' : `var(--s${corDaTemporada[k]})`}"></i><b>${naRodada(k, n).pos}º</b> ${naRodada(k, n).pts} pts, ${k == emFoco ? `<b>${k}</b>` : k}`,
        )
        .join('<br>');
    tp.style.left = Math.max(0, Math.min(W - tp.offsetWidth, x(n) + (x(n) > W / 2 ? -tp.offsetWidth - 10 : 10))) + 'px';
  };
  g1.D = dica;
  document
    .querySelectorAll('.tsi')
    .forEach(t => t.classList.toggle('apg', !!emFoco && t.querySelector('select').value != emFoco));
  g1.classList.toggle('zon', z);
  g1.onpointerdown = e => {
    const G = (g1.G = g1.G || new Map());
    if (e.isPrimary) G.clear();
    G.set(e.pointerId, e.clientX);
    try {
      g1.setPointerCapture(e.pointerId);
    } catch (_) {}
    g1.I = { X: [...G.values()], v: intervalo(), m: false, ps };
    if (G.size == 1) dica(e);
    else some();
  };
  g1.onpointermove = e => {
    const G = g1.G,
      I = g1.I;
    if (!G || !G.has(e.pointerId)) {
      if (e.pointerType == 'mouse') dica(e);
      return;
    }
    G.set(e.pointerId, e.clientX);
    const X = [...G.values()],
      L = g1.getBoundingClientRect().left + l;
    if (X.length > 1) {
      const d0 = Math.max(24, Math.abs(I.X[0] - I.X[1])),
        d = Math.max(24, Math.abs(X[0] - X[1])),
        c0 = I.v[0] + ((I.X[0] + I.X[1]) / 2 - L) / I.ps,
        w = ((I.v[1] - I.v[0]) * d0) / d,
        cf = ((X[0] + X[1]) / 2 - L) / (W - l - r);
      I.m = true;
      mudarIntervalo(c0 - cf * w, c0 - cf * w + w);
      return;
    }
    if (zoom && I.X.length == 1) {
      const dx = X[0] - I.X[0];
      if (I.m || Math.abs(dx) > 8) {
        I.m = true;
        const o = Math.round(dx / I.ps);
        if (I.v[0] - o != zoom[0]) mudarIntervalo(I.v[0] - o, I.v[1] - o);
      }
      return;
    }
    if (I.X.length == 1) dica(e);
  };
  g1.onpointerup = g1.onpointercancel = e => {
    const I0 = g1.I;
    if (e.type == 'pointerup' && I0 && !I0.m && I0.X.length == 1 && Math.abs(e.clientX - I0.X[0]) < 8 && S.length > 1) {
      const b = g1.getBoundingClientRect(),
        X = e.clientX - b.left,
        Y = e.clientY - b.top;
      let q;
      if (X > W - r + 4) q = en.map(z => ({ k: z.k, d: Math.abs(z.y - Y) }));
      else {
        const u = Math.max(A, Math.min(B, A + (X - l) / ps)),
          i = Math.min(B - 1, Math.floor(u)),
          f = B > A ? u - i : 0;
        q = S.map(k => {
          const a = y(naRodada(k, B > A ? i : A)[medida]),
            c = y(naRodada(k, B > A ? i + 1 : A)[medida]);
          return { k, d: Math.abs(a + (c - a) * f - Y) / Math.max(1, Math.hypot(1, (c - a) / ps) * 0.8) };
        });
      }
      q.sort((a, b) => a.d - b.d);
      const n = q[0].d < (e.pointerType == 'mouse' ? 9 : 16) ? q[0].k : null,
        v = n == emFoco ? null : n;
      g1.G?.clear();
      if (v != emFoco) {
        emFoco = v;
        desenharLinhas();
        g1.D(e);
        return;
      }
    }
    g1.G?.delete(e.pointerId);
    if (g1.G?.size) g1.I = { X: [...g1.G.values(), 0], v: intervalo(), m: true, ps: 1 };
    if (e.type == 'pointercancel') some();
  };
  g1.onpointerleave = e => {
    if (!g1.G?.size) some();
  };
  g1.onwheel = e => {
    if (e.ctrlKey) {
      e.preventDefault();
      aproximar(e.deltaY > 0 ? 1.18 : 0.85, Math.max(A, Math.min(B, rx(e))));
    } else if (zoom && Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
      e.preventDefault();
      g1.wa = (g1.wa || 0) + e.deltaX;
      const o = Math.trunc(g1.wa / ps);
      if (o) {
        g1.wa -= o * ps;
        mudarIntervalo(A + o, B + o);
      }
    }
  };
}
export function desenharGraficosDasRodadas() {
  const g1 = $('#g1');
  if (!g1) return;
  const P = medida == 'pos',
    S = Object.keys(corDaTemporada).sort((a, b) => corDaTemporada[a] - corDaTemporada[b]);
  desenharLinhas();
  const barras = (el, D, o) => {
    const W = el.clientWidth,
      H = 230,
      l = 30,
      t = 34,
      b = 24,
      E = escala(Math.max(1, ...D.map(d => d.v))),
      mx = E.m,
      st = (W - l) / D.length,
      w = Math.min(24, st - 2),
      h = v => (v * (H - t - b)) / mx;
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="group" aria-label="${o.a}">${o.z ? `<rect class="zr" x="${l + st * 16}" y="${t - 16}" width="${st * 4}" height="${H - t - b + 16}" rx="4"/>` : ''}${eixoVertical(E, W, l, v => H - b - h(v), o.u)}${D.map(
      (d, i) => {
        const X = l + st * i + (st - w) / 2,
          z = h(d.v),
          y = H - b - z,
          k = Math.min(4, z);
        return `<g data-b="${i}" tabindex="0" role="button" aria-label="${d.a}"><rect x="${l + st * i}" y="0" width="${st}" height="${H}" fill="transparent"/>${d.v ? `<path class="bar" d="M${X} ${H - b}V${y + k}Q${X} ${y} ${X + k} ${y}H${X + w - k}Q${X + w} ${y} ${X + w} ${y + k}V${H - b}Z"/>${st > 17 ? `<text class="fo" x="${l + st * (i + 0.5)}" y="${y - 5}" text-anchor="middle">${d.v}</text>` : ''}` : ''}${!o.s || W > 430 || i % 2 == 0 ? `<text x="${l + st * (i + 0.5)}" y="${H - 7}" text-anchor="middle">${d.l}</text>` : ''}</g>`;
      },
    ).join('')}</svg><div class="tp" hidden></div>`;
    const tp = el.querySelector('.tp'),
      sh = e => {
        const g = e.target.closest('[data-b]');
        if (!g) {
          tp.hidden = true;
          return;
        }
        const i = +g.dataset.b;
        tp.hidden = false;
        tp.style.whiteSpace = 'normal';
        tp.style.maxWidth = Math.min(260, W) + 'px';
        tp.textContent = D[i].a;
        tp.style.left = Math.max(0, Math.min(W - tp.offsetWidth, l + st * (i + 0.5) - tp.offsetWidth / 2)) + 'px';
        tp.style.top = H + 2 + 'px';
      };
    el.onpointermove = el.onfocusin = el.onpointerdown = sh;
    el.onpointerleave = el.onfocusout = () => (tp.hidden = true);
    el.onclick = e => {
      const g = e.target.closest('[data-b]');
      if (g && D[+g.dataset.b].h && e.pointerType != 'touch') location.hash = D[+g.dataset.b].h;
    };
  };
  const T = temporadasNaSerieA();
  barras(
    $('#g2'),
    Array.from({ length: 20 }, (_, i) => {
      const p = i + 1,
        q = classificacao.filter(z => z.pos == p && (periodo == 't' || z.r == rodada));
      return {
        v: q.length,
        l: p + 'º',
        a:
          periodo == 'r'
            ? q.length
              ? `${p}º lugar: ${q.map(z => z.t).join(', ')}`
              : `${p}º lugar: nenhuma temporada`
            : `${p}º lugar: ${plural(q.length, 'rodada', 'rodadas')}`,
      };
    }),
    { z: 1, s: 1, u: periodo == 'r' ? 'Temporadas' : 'Rodadas', a: 'Histograma das posições do Vasco' },
  );
  barras(
    $('#g3'),
    T.map(t => ({
      v: naRodada(t, rodada).pts,
      l: "'" + t.slice(2),
      a: `${t}: ${naRodada(t, rodada).pts} pontos, ${naRodada(t, rodada).pos}º lugar`,
      h: endereco('', { t, c: 'Brasileirão' }),
    })),
    { s: 1, u: 'Pontos', a: 'Pontos em cada temporada' },
  );
}
