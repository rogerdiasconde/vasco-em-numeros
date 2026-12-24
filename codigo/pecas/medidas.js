import { jogos, nomeCurto, previstos } from '../nucleo/dados.js';
import { faseCompleta } from '../nucleo/jogo.js';
import { $ } from '../nucleo/textos.js';
import { tabelaDeJogos } from './linhas.js';

const regua = document.createRange();
// larguras fixas: medidas uma vez com os maiores textos de toda a base, para as colunas não andarem ao trocar de jogo
let largurasGuardadas = {};
let amostraPronta = null;
const amostra = () =>
  amostraPronta ||
  (amostraPronta = (() => {
    const A = [...jogos, ...previstos],
      o = new Set(),
      t = (f, n) => {
        const v = new Map();
        A.forEach(j => {
          const x = f(j);
          if (x && !v.has(x)) v.set(x, j);
        });
        [...v]
          .sort((a, b) => String(b[0]).length - String(a[0]).length)
          .slice(0, n)
          .forEach(x => o.add(x[1]));
      };
    t(j => j.a, 14);
    t(j => j.a && (nomeCurto[j.a] || j.a), 14);
    t(j => j.e, 14);
    t(j => j.e && (nomeCurto[j.e] || j.e), 14);
    t(j => (j.pj ? '' : faseCompleta(j)), 12);
    t(j => (j.pj ? j.f : ''), 6);
    t(j => j.c, 6);
    t(j => j.j, 8);
    t(j => (j.p ? 'p' + j.p + j.gp + j.gc : ''), 4);
    return tabelaDeJogos([...o], {});
  })());
function alinharLinhaDoAno() {
  const a = $('#ano .ya');
  if (!a) return;
  a.style.marginTop = '';
  const y = a.getBoundingClientRect().top + scrollY;
  a.style.marginTop = 4 + Math.ceil(y) - y + 'px';
  const w = a.querySelector('.yj .yt')?.clientWidth;
  if (w)
    a.querySelectorAll('.yg').forEach(g => {
      const l = g.dataset.l || (g.dataset.l = parseFloat(g.style.left));
      const d = devicePixelRatio || 1,
        x = Math.round(((w * l) / 100) * d) / d,
        p = g.previousElementSibling;
      g.style.left = x + 'px';
      g.classList.toggle('cola', !!p?.dataset.l && x - parseFloat(p.style.left) <= g.offsetWidth);
    });
}
const ajustarAosPontosDaTela = () => {
  const d = devicePixelRatio || 1,
    r = document.documentElement.style;
  for (const n of [2, 3, 4, 6, 17, 24, 26, 30, 32]) r.setProperty('--p' + n, Math.max(1, Math.round(n * d)) / d + 'px');
  return d;
};
function igualarQuadradinhos() {
  const d = ajustarAosPontosDaTela();
  document.querySelectorAll('.mj').forEach(m => {
    const n = m.children.length,
      W = m.clientWidth,
      g = Math.round(2 * d);
    m.style.setProperty(
      '--w',
      Math.max(1, Math.min(Math.round(17 * d), Math.floor((W * d - (n - 1) * g) / n))) / d + 'px',
    );
  });
  document.querySelectorAll('.cj').forEach(c => {
    c.style.gridTemplateColumns = '';
    if (innerWidth > 700) {
      const n = c.children.length,
        g = Math.round(4 * d);
      c.style.gridTemplateColumns = `repeat(${n},${Math.min(Math.round(64 * d), Math.floor((c.clientWidth * d - (n - 1) * g) / n)) / d}px)`;
    } else
      c.querySelectorAll(':scope>div>div').forEach(r => {
        const n = r.children.length,
          g = Math.round(3 * d);
        r.style.setProperty(
          '--w',
          Math.min(Math.round(42 * d), Math.floor((r.clientWidth * d - (n - 1) * g) / n)) / d + 'px',
        );
      });
  });
}
export function ajustarMedidas() {
  igualarQuadradinhos();
  alinharLinhaDoAno();
  const M = $('#m'),
    T = [...M.querySelectorAll('.tb')].filter(t => t.querySelector('.gm') && t.clientWidth);
  if (!T.length) return;
  const W = Math.min(...T.map(t => t.clientWidth)),
    ck = W + '|' + (document.fonts?.check('16px Archivo') ? 1 : 0),
    pr = () => {
      const d = document.createElement('div');
      d.style.cssText = 'position:absolute;visibility:hidden;left:0;top:0;height:0;overflow:hidden;width:' + W + 'px';
      d.innerHTML = amostra();
      M.append(d);
      return d;
    };
  const usa = x => {
    M.dataset.g = x.g;
    for (const k in x.v) M.style.setProperty(k, x.v[k]);
    if (x.g == 'l') {
      const C = [...M.querySelectorAll('.gm:not(.h)>*,.gm:not(.h)>.m>*')].filter(
        e => e.querySelector('.sh') && !e.classList.contains('m'),
      );
      C.forEach(e => e.classList.remove('cu'));
      C.filter(e => {
        regua.selectNodeContents(e);
        return regua.getBoundingClientRect().width > e.clientWidth + 1;
      }).forEach(e => e.classList.add('cu'));
    }
  };
  if (largurasGuardadas[ck]) {
    usa(largurasGuardadas[ck]);
    return;
  }
  const D = pr(),
    R = [...D.querySelectorAll('.gm')],
    lar = e => {
      regua.selectNodeContents(e);
      return regua.getBoundingClientRect().width;
    };
  let r0;
  const TT = {};
  for (const [g, gap] of [
    ['l', 14],
    ['c', 9],
  ]) {
    M.dataset.g = g;
    const w = Array(11).fill(0);
    R.forEach(r => {
      const h = r.classList.contains('h'),
        c = [...r.children].flatMap(e => (e.classList.contains('m') ? [...e.children] : [e]));
      if (h) {
        const x = [c[0], c[1], c[2], , , , c[4], c[5], c[6]];
        x.forEach((e, i) => {
          if (e) w[i] = Math.max(w[i], lar(e));
        });
        return;
      }
      c.forEach((e, i) => {
        if (i < 9) w[i] = Math.max(w[i], lar(e));
      });
    });
    w[3] = w[5] = Math.max(w[3], w[5]);
    w[9] = g == 'l' ? 28 : 24;
    w[10] = 20;
    const t = w.map(Math.ceil),
      so = W - t.reduce((a, b) => a + b) - gap * 10;
    TT[g] = t;
    if ((so >= 0 && g == 'l') || g == 'c') {
      const L = TT.l,
        m = TT.c?.map(x => Math.ceil(x * 1.09) + 2),
        ix = [3, 5, 7, 8];
      if (g == 'c') {
        const fx = [0, 1, 2, 4, 6, 9, 10].reduce((q, i) => q + L[i], 0),
          av = W - 140 - fx,
          mi = ix.reduce((q, i) => q + Math.min(m[i], L[i]), 0),
          ma = ix.reduce((q, i) => q + L[i], 0),
          f = (av - mi) / (ma - mi);
        if (f >= 0.3) {
          r0 = {
            g: 'l',
            v: {
              '--gm': L.map(
                (x, i) =>
                  (ix.includes(i) ? Math.floor(Math.min(m[i], x) + (x - Math.min(m[i], x)) * Math.min(1, f)) : x) +
                  'px',
              ).join(' '),
            },
          };
          break;
        }
        if (so < 0) continue;
      }
      const p = [0, 0, 0, 0.2, 0, 0.2, 0.2, 0.2, 0.2, 0, 0];
      r0 = { g, v: { '--gm': t.map((x, i) => Math.floor(x + so * p[i]) + 'px').join(' ') } };
      break;
    }
  }
  if (!r0) {
    M.dataset.g = 'p';
    const K =
      Math.ceil(Math.max(...R.filter(r => !r.classList.contains('h')).map(r => lar(r.querySelector('.k'))))) + 'px';
    M.style.setProperty('--k', K);
    M.style.setProperty('--nf', '15px');
    const Q = [...D.querySelectorAll('.gm:not(.h) .ho,.gm:not(.h) .aw')],
      z = Math.min(1, ...Q.map(e => (e.clientWidth - 1) / lar(e)));
    r0 = { g: 'p', v: { '--k': K, '--nf': Math.max(12, Math.floor(15 * z * 4) / 4) + 'px' } };
  }
  D.remove();
  largurasGuardadas[ck] = r0;
  usa(r0);
}
