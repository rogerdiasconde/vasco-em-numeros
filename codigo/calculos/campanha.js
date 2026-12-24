import { somar } from './retrospecto.js';
import { classificacao, posicaoNaSerieB, realizados, vagas } from '../nucleo/dados.js';
import { nomeDaRodada } from '../nucleo/jogo.js';
import { juntarComE } from '../nucleo/textos.js';

export const ORDEM_DAS_FASES = [
  'Final',
  'Semifinal',
  'Quartas de final',
  'Oitavas de final',
  'Playoffs',
  'Fase de grupos',
  '5ª fase',
  '4ª fase',
  '3ª fase',
  '2ª fase',
  '1ª fase',
];
const FASE_EM_POUCAS_LETRAS = {
  'Semifinal': 'SEMI',
  'Quartas de final': 'QUA',
  'Oitavas de final': 'OIT',
  'Playoffs': 'PLAY',
  'Fase de grupos': 'GRU',
  'Primeira fase': '1ª F',
};
export function campanha(c, t) {
  const q = realizados.filter(j => j.c == c && j.t == t);
  if (c == 'Brasileirão' || c == 'Série B') {
    const p = c == 'Série B' ? posicaoNaSerieB[t] : naRodada(t, 38)?.pos;
    return p
      ? { r: p, l: p == 1 ? 'Campeão' : p + 'º lugar', u: p + 'º', k: p == 1 ? 'T' : '' }
      : { r: 99, l: '–', u: '–' };
  }
  if (c == 'Carioca') {
    for (const f of ['Final', 'Semifinal', 'Quartas de final']) {
      const x = q.findLast(j => j.f == f);
      if (x) return campanhaNaFase(x, ORDEM_DAS_FASES.indexOf(f), f);
    }
    for (const f of ['Final', 'Semifinal']) {
      const x = q.findLast(j => j.rd.startsWith(f + ' da Taça'));
      if (x) return { r: f == 'Final' ? 20 : 21, l: x.rd, u: /Rio/.test(x.rd) ? 'T. RIO' : 'T. GUA' };
    }
    return { r: 30, l: 'Primeira fase', u: '1ª F' };
  }
  let b = 99,
    x;
  q.forEach(j => {
    const f = /^\d+$/.test(j.f) ? 'Fase de grupos' : nomeDaRodada(j.f),
      i = ORDEM_DAS_FASES.indexOf(f);
    if (i >= 0 && i <= b) {
      b = i;
      x = j;
    }
  });
  return campanhaNaFase(x, b, ORDEM_DAS_FASES[b]);
}
const campanhaNaFase = (x, r, f) =>
  x.k == 'T'
    ? { r: -1, l: 'Campeão', u: '', k: 'T' }
    : x.k == 'W'
      ? { r, l: 'Vice-campeão', u: 'VICE' }
      : { r, l: f, u: FASE_EM_POUCAS_LETRAS[f] || f.replace(' fase', 'F') };
export const anosDisputados = c => [...new Set(realizados.filter(j => j.c == c).map(j => j.t))].sort((a, b) => b - a);
export const melhorCampanha = c => {
  const a = anosDisputados(c).map(t => ({ t, ...campanha(c, t) })),
    m = Math.min(...a.map(x => x.r)),
    z = a.filter(x => x.r == m);
  return z[0].l + ' em ' + juntarComE(z.map(x => x.t).reverse());
};
export const temporadasNaSerieA = () => [...new Set(classificacao.map(p => p.t))].sort();
export const naRodada = (t, r) => classificacao.find(p => p.t == t && p.r == r);
export const somarAteRodada = (t, r) => somar(realizados.filter(j => j.c == 'Brasileirão' && j.t == t && +j.f <= r));
export const mediaDeVaga = i => {
  const v = Object.values(vagas)
    .map(x => x[i])
    .filter(Boolean);
  return Math.round(v.reduce((a, b) => a + b, 0) / v.length);
};
