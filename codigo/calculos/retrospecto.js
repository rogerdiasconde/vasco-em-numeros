import { valorDe } from '../nucleo/endereco.js';

export const somar = q => {
  const o = { J: q.length, V: 0, E: 0, D: 0, gp: 0, gc: 0 };
  q.forEach(j => {
    o[j.s]++;
    o.gp += j.gp;
    o.gc += j.gc;
  });
  o.ap = o.J ? (((3 * o.V + o.E) / (3 * o.J)) * 100).toFixed(1).replace('.', ',').replace('100,0', '100') + '%' : '–';
  return o;
};
export const jogosSem = (q, bad) => {
  let n = 0;
  for (let i = q.length - 1; i >= 0 && q[i].s != bad; i--) n++;
  return n;
};
export const agrupar = (q, k) => {
  const m = new Map();
  q.forEach(j => {
    const v = valorDe(j, k);
    if (v) (m.get(v) || m.set(v, []).get(v)).push(j);
  });
  return [...m].map(([v, x]) => ({ v, ...somar(x) })).sort((x, y) => (k == 't' ? y.v - x.v : y.J - x.J));
};
export const pontos = o => 3 * o.V + o.E;
// ---- recordes e retrospectiva
export const TIPOS_DE_SEQUENCIA = [
  ['Vitórias seguidas', j => j.s == 'V'],
  ['Sem perder', j => j.s != 'D'],
  ['Marcando gol', j => j.gp > 0],
  ['Sem sofrer gol', j => !j.gc],
  ['Derrotas seguidas', j => j.s == 'D'],
  ['Sem vencer', j => j.s != 'V'],
  ['Sem marcar gol', j => !j.gp],
];
export const maiorSequencia = (q, f) => {
  let m = { n: 0, x: 0 },
    c = 0;
  q.forEach((j, i) => {
    c = f(j) ? c + 1 : 0;
    if (c && (i == q.length - 1 || !f(q[i + 1]))) {
      if (c > m.n) m = { n: c, a: q[i - c + 1], b: j, x: 1 };
      else if (c == m.n) m = { ...m, a: q[i - c + 1], b: j, x: m.x + 1 };
    }
  });
  return m;
};
export const mataMata = q => {
  q = q.filter(j => j.c != 'Série B');
  const a = q.filter(j => /[CT]/.test(j.k || '')).length,
    b = q.filter(j => /[XW]/.test(j.k || '')).length;
  return a + b ? { a, b } : null;
};
