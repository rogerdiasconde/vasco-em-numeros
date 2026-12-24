import { ESTADOS, jogos, lugarDoTime, lugarPorExtenso, nomeCurto, nomesDeBusca, realizados } from '../nucleo/dados.js';
import { atende, endereco, enderecoDoJogo, NOME_DO_FILTRO, rotulo, valorDe } from '../nucleo/endereco.js';
import { confronto, quando } from '../nucleo/jogo.js';
import { $, esc, plural, simplificar } from '../nucleo/textos.js';

// ---- busca
let indice = null;
const PALAVRAS_IGNORADAS = new Set(
  'x contra vs vasco no na em de do da dos das jogo jogos e o a os as pelo pela com'.split(' '),
);
function montarIndice() {
  indice = [];
  const K = ['a', 'c', 'n', 'e', 't', 'm', 's', 'f'],
    R = { a: 0, c: 0, t: 0, n: 1, e: 1, m: 2, s: 2, f: 3 };
  K.forEach(k => {
    const m = new Map();
    jogos.forEach(j => {
      const v = valorDe(j, k);
      if (v) m.set(v, (m.get(v) || 0) + 1);
    });
    m.forEach((n, v) => {
      const al = ((nomesDeBusca[k] || {})[v] || []).map(x => x.nome),
        sn = nomeCurto[v] ? [nomeCurto[v]] : [];
      indice.push({
        k,
        v,
        n,
        r: R[k],
        w: [
          rotulo(k, v),
          ...sn,
          ...al,
          ...(k == 's'
            ? [{ V: 'vitória ganhou', E: 'empate empatou', D: 'derrota perdeu' }[v]]
            : k == 'm'
              ? [v == 'Casa' ? 'casa mandante' : 'fora visitante']
              : k == 'f'
                ? [v.replace(/(\d+)ª/, '$1')]
                : k == 'a' && lugarDoTime[v] && !ESTADOS[lugarDoTime[v]]
                  ? [lugarDoTime[v]]
                  : []),
        ].map(x => simplificar(x)),
        al,
      });
    });
  });
}
const procurarNoIndice = p =>
  indice
    .map(e => {
      let b = 0,
        via = '';
      e.w.forEach((w, i) => {
        const W = w.split(' ');
        if (p.every(x => W.some(y => (/^\d+$/.test(x) && e.k != 't' ? y == x : y.startsWith(x))))) {
          const s = w == p.join(' ') ? 3 : w.startsWith(p.join(' ')) ? 2 : 1;
          if (s > b) {
            b = s;
            via = e.al.find(x => simplificar(x) == w) || '';
          }
        }
      });
      return b ? { ...e, p: b, via } : 0;
    })
    .filter(Boolean)
    .sort((a, b) => b.p - a.p || a.r - b.r || b.n - a.n);
function procurar(t) {
  if (!indice) montarIndice();
  const o = [],
    D = /^\s*(\d{1,2})[\/.-](\d{1,2})(?:[\/.-](\d{2,4}))?\s*$/.exec(t),
    G = /^\s*(\d{1,2})\s*(?:x|×|a)\s*(\d{1,2})\s*$/i.exec(t);
  const js = (x, n) =>
    x
      .slice(-(n || 8))
      .reverse()
      .map(j => ({ h: '#' + enderecoDoJogo(j), t: confronto(j), s: `${quando(j)}, ${j.c}` }));
  if (D) {
    const k = D[2].padStart(2, '0') + '-' + D[1].padStart(2, '0'),
      y = D[3] && (D[3].length == 2 ? '20' + D[3] : D[3]);
    return js(
      jogos.filter(j => j.d.slice(5) == k && (!y || j.d.slice(0, 4) == y)),
      20,
    );
  }
  if (G) {
    const [a, b] = [+G[1], +G[2]],
      x = realizados.filter(j => (j.gp == a && j.gc == b) || (j.gp == b && j.gc == a));
    return x.length
      ? [
          {
            n: `${plural(x.length, 'jogo terminou', 'jogos terminaram')} ${a} × ${b}. ${x.length > 8 ? 'Os 8 mais recentes:' : ''}`,
          },
          ...js(x),
        ]
      : [];
  }
  const p = simplificar(t)
    .split(' ')
    .filter(x => x && !PALAVRAS_IGNORADAS.has(x));
  if (!p.length) return o;
  const um = procurarNoIndice(p),
    url = f => endereco(f.s ? 'jogos' : '', f);
  um.slice(0, p.length > 1 ? 4 : 8).forEach(e =>
    o.push({
      h: url({ [e.k]: e.v }),
      t: e.k == 'a' ? 'Vasco × ' + e.v : rotulo(e.k, e.v),
      s: `${e.via ? 'antes ou também ' + e.via + ', ' : ''}${NOME_DO_FILTRO[e.k]}, ${e.k == 'a' && lugarPorExtenso(e.v) ? lugarPorExtenso(e.v) + ', ' : ''}${plural(e.n, 'jogo', 'jogos')}`,
    }),
  );
  if (p.length > 1) {
    const Z = [];
    const go2 = (i, f, sc) => {
      if (i == p.length) {
        const n = jogos.filter(j => atende(j, f)).length;
        if (n && Object.keys(f).length > 1) Z.push({ f, n, sc });
        return;
      }
      for (let k = p.length; k > i; k--)
        procurarNoIndice(p.slice(i, k))
          .slice(0, 4)
          .forEach(e => {
            if (!f[e.k] && (e.p > 1 || p.slice(i, k).join('').length > 2))
              go2(k, { ...f, [e.k]: e.v }, sc + e.p * 2 - 3 - e.r * 0.3);
          });
    };
    if (p.length < 8) go2(0, {}, 0);
    const vi = new Set();
    Z.sort((a, b) => b.sc - a.sc || b.n - a.n).forEach(z => {
      const f = {};
      ['a', 'c', 'f', 't', 'e', 'n', 'm', 's'].forEach(k => {
        if (z.f[k]) f[k] = z.f[k];
      });
      const h = url(f);
      if (vi.has(h) || vi.size > 5) return;
      vi.add(h);
      o.push({
        h,
        t: Object.entries(f)
          .map(([k, v]) => (k == 'a' ? 'Vasco × ' + v : rotulo(k, v)))
          .join(', '),
        s: plural(z.n, 'jogo', 'jogos'),
        z: 1,
      });
    });
    if (um[0]?.p < 3) o.sort((a, b) => (b.z || 0) - (a.z || 0));
  }
  return o;
}
export function mostrarResultados() {
  const v = $('#bgi').value,
    o = v.trim() ? procurar(v) : null;
  $('#bgr').innerHTML = o
    ? o.length
      ? o
          .map(x =>
            x.n
              ? `<p class="mut">${x.n}</p>`
              : `<a href="${x.h}"><b>${esc(x.t).replace(/&amp;amp;/g, '&amp;')}</b><span>${esc(x.s)}</span></a>`,
          )
          .join('')
      : '<p class="mut">Nada encontrado. Confira o nome ou tente só uma parte dele.</p>'
    : `<p class="mut">Digite um time, técnico, estádio, campeonato, ano, data ou placar. Dá para juntar.</p><div class="exs">${['Flamengo 2025', 'São Januário', 'Copa do Brasil final', '3 x 0', '21/12'].map(x => `<button data-ex="${x}">${x}</button>`).join('')}</div>`;
}
export const abrirBusca = () => {
  const d = $('#bg');
  if (d.open) return;
  $('#bgi').value = '';
  mostrarResultados();
  d.showModal();
  $('#bgi').focus();
};
