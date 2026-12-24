import { jogos, previstos, realizados } from '../nucleo/dados.js';
import { diasEntre, hoje } from '../nucleo/datas.js';
import { filtros } from '../nucleo/endereco.js';
import { guardarPreferencia, lerPreferencia } from '../nucleo/preferencias.js';

const numeroDaRodada = f => (/^\d+(ª rodada)?$/.test(f) ? parseInt(f) : f);
export function aindaPodeAcontecer(p) {
  const q = jogos.filter(j => j.c == p.c && j.t == p.t);
  if (q.some(j => /[XWT]/.test(j.k || ''))) return false;
  const z = q.filter(j => numeroDaRodada(j.f) === numeroDaRodada(p.f));
  return !((typeof numeroDaRodada(p.f) == 'number' && z.length) || z.length > 1 || z.some(j => j.k || j.d >= p.d));
}
export let campeonatoInteiro = lerPreferencia('inteiro');
export function alternarInteiro() {
  campeonatoInteiro = !campeonatoInteiro;
  guardarPreferencia('inteiro', campeonatoInteiro);
}
export const previstosNoFiltro = () =>
  !campeonatoInteiro || Object.keys(filtros).some(k => !'cdt'.includes(k))
    ? []
    : previstos.filter(
        p =>
          p.d >= hoje() &&
          aindaPodeAcontecer(p) &&
          (!filtros.c || filtros.c == p.c) &&
          (!filtros.d || filtros.d == p.d) &&
          (!filtros.t || filtros.t == p.t),
      );
// ritmo: cada jogo é de meio de semana (ter a qui) ou de fim de semana (sex a seg). Pular um deles dá uma semana livre
const metadeDaSemana = d => {
  const n = diasEntre('2005-01-04', d);
  return 2 * Math.floor(n / 7) + (n % 7 >= 3 ? 1 : 0);
};
export function sequenciasSemFolga(D) {
  D = [...new Set(D)].sort();
  const o = [];
  D.forEach(d => {
    const u = o.at(-1);
    if (u && metadeDaSemana(d) - metadeDaSemana(u.b) < 2) {
      u.b = d;
      u.n++;
    } else
      o.push({
        a: d,
        b: d,
        n: 1,
        g: u ? diasEntre(u.b, d) - 1 : 0,
        z: u ? metadeDaSemana(d) - metadeDaSemana(u.b) : 0,
        p: u?.b,
      });
  });
  return o;
}
export const recordeSemFolga = () => {
  let m = { n: 0 };
  new Set(realizados.map(j => j.t)).forEach(t =>
    sequenciasSemFolga(realizados.filter(j => j.t == t).map(j => j.d)).forEach(s => {
      if (s.n > m.n) m = { ...s, t };
    }),
  );
  return m;
};
