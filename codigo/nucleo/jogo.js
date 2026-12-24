import { dataCompleta } from './datas.js';
import { esc } from './textos.js';

export const quando = j => dataCompleta(j.d) + (j.j ? ', a confirmar' : '');
export const placar = j =>
  j.m == 'Casa' ? `Vasco ${j.gp} × ${j.gc} ${esc(j.a)}` : `${esc(j.a)} ${j.gc} × ${j.gp} Vasco`;
export const nomeDaRodada = f => {
  const m = /^(TG |TR |1ª Fase )?(\d+)$/.exec(f);
  return m
    ? m[2] + 'ª rodada' + (m[1] == 'TR ' ? ' da Taça Rio' : '')
    : f
        .replace(/ Taça Rio$/, ' da Taça Rio')
        .replace(/ TG$/, ' da Taça Guanabara')
        .replace(/ TR$/, ' da Taça Rio')
        .replace('ª Fase', 'ª fase');
};
export const faseCompleta = j => (/^TG \d/.test(j.f) ? 'Taça Guanabara, ' : '') + j.rd;
export const faseCurta = f =>
  ({
    'Final': 'FINAL',
    'Semifinal': 'SEMI',
    'Oitavas de final': 'OIT.',
    'Quartas de final': 'QUA.',
    'Playoffs': 'PLAY.',
  })[f] || parseInt(f) + 'ª';
export const intervaloDeDatas = j => {
  const m = /^(\d\d)(?:\/(\d\d))?–(\d\d)\/(\d\d)$/.exec(j.j || '');
  return m ? [j.t + '-' + (m[2] || m[4]) + '-' + m[1], j.t + '-' + m[4] + '-' + m[3]] : [j.d, j.d];
};
export const DESFECHOS = {
  C: ['ok', 'Classificado', '✓'],
  X: ['no', 'Eliminado', '✕'],
  T: [
    'tf',
    'Campeão',
    '<svg viewBox="0 0 24 24" width="1.15em" height="1.15em" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 3h10v7a5 5 0 0 1-10 0z" fill="currentColor"/><path d="M7 5H3v1.5A4.5 4.5 0 0 0 7.5 11M17 5h4v1.5a4.5 4.5 0 0 1-4.5 4.5M12 15v4M8 21h8"/></svg>',
  ],
  W: ['no', 'Vice-campeão', '✕'],
};
export const textoDoDesfecho = j => {
  const t = DESFECHOS[j.k][1];
  if (!/^[TW]$/.test(j.k)) return t;
  const x =
    j.c == 'Carioca'
      ? /TG$/.test(j.f)
        ? 'da Taça Guanabara'
        : /TR$|Taça Rio$/.test(j.f)
          ? 'da Taça Rio'
          : 'do Carioca'
      : j.c == 'Copa do Brasil'
        ? 'da Copa do Brasil'
        : j.c == 'Série B'
          ? 'da Série B'
          : 'da ' + j.c;
  return t + ' ' + x;
};
export const horario = j => j.h || (j.s ? '' : 'a confirmar');
export const confronto = j => (j.s ? placar(j) : j.m == 'Casa' ? 'Vasco × ' + esc(j.a) : esc(j.a) + ' × Vasco');
export const trofeu = () => DESFECHOS.T[2];
