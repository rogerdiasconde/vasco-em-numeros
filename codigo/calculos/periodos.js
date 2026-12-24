// Pedaços de temporada, para comparar um ano com outro na mesma altura.

import { marcados, realizados } from '../nucleo/dados.js';

/** "0-05-31" para 31 de maio da temporada, "1-02-10" se o jogo foi no ano seguinte. Serve para comparar anos. */
export const diaNaTemporada = (temporada, data) => +data.slice(0, 4) - +temporada + data.slice(4);

export const emAndamento = temporada =>
  marcados.some(jogo => jogo.t == temporada) && realizados.some(jogo => jogo.t == temporada);

/**
 * Corta os jogos de uma temporada. O período é:
 * '' ano inteiro; 'd' até a mesma data (limite); 'm05' até o fim de maio; 'n10' os 10 primeiros jogos.
 */
export function cortarPeriodo(jogos, periodo, limite) {
  if (!periodo) return jogos;
  const tipo = periodo[0];
  if (tipo == 'n') return jogos.slice(0, +periodo.slice(1));
  const ultimoDia = tipo == 'd' ? limite : '0-' + periodo.slice(1) + '-31';
  return jogos.filter(jogo => diaNaTemporada(jogo.t, jogo.d) <= ultimoDia);
}
