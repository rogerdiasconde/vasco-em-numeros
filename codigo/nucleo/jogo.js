// Textos de um jogo: placar, rodada e desfecho.

import { dataCompleta } from './datas.js';
import { esc } from './textos.js';

export const emCasa = jogo => jogo.m == 'Casa';

/** Vasco 1 × 2 Corinthians, com o mandante primeiro. */
export const placar = jogo =>
  emCasa(jogo) ? `Vasco ${jogo.gp} × ${jogo.gc} ${esc(jogo.a)}` : `${esc(jogo.a)} ${jogo.gc} × ${jogo.gp} Vasco`;
/** Vasco × Corinthians */
export const duelo = jogo => (emCasa(jogo) ? 'Vasco × ' + esc(jogo.a) : esc(jogo.a) + ' × Vasco');
/** Placar, se já houve jogo. Se não, só os times. */
export const confronto = jogo => (jogo.s ? placar(jogo) : duelo(jogo));

/** Pênaltis da disputa, com o Vasco primeiro: "4 × 3". */
export const placarDaDisputa = (jogo, espaco = ' ') => esc(jogo.p.replace('x', `${espaco}×${espaco}`));

export const quando = jogo => dataCompleta(jogo.d) + (jogo.j ? ', a confirmar' : '');
export const horario = jogo => esc(jogo.h || (jogo.s ? '' : 'a confirmar'));

/** Datas possíveis de um jogo sem dia confirmado: "12/05–14/05" ou "12–14/05". */
export function intervaloDeDatas(jogo) {
  const partes = /^(\d\d)(?:\/(\d\d))?–(\d\d)\/(\d\d)$/.exec(jogo.j || '');
  if (!partes) return [jogo.d, jogo.d];
  const [, diaInicial, mesInicial, diaFinal, mesFinal] = partes;
  const ano = jogo.d.slice(0, 4);
  return [`${ano}-${mesInicial || mesFinal}-${diaInicial}`, `${ano}-${mesFinal}-${diaFinal}`];
}

/** Nos dados, a rodada do Carioca vem como "TG 3" (Taça Guanabara) ou "TR 3" (Taça Rio). */
export function nomeDaRodada(fase) {
  const [, prefixo, numero] = /^(TG |TR |1ª Fase )?(\d+)$/.exec(fase) || [];
  if (numero) return numero + 'ª rodada' + (prefixo == 'TR ' ? ' da Taça Rio' : '');
  return fase
    .replace(/ Taça Rio$/, ' da Taça Rio')
    .replace(/ TG$/, ' da Taça Guanabara')
    .replace(/ TR$/, ' da Taça Rio')
    .replace('ª Fase', 'ª fase');
}
export const faseCompleta = jogo => (/^TG \d/.test(jogo.f) ? 'Taça Guanabara, ' : '') + jogo.rd;

const FASE_CURTA = {
  'Final': 'FINAL',
  'Semifinal': 'SEMI',
  'Oitavas de final': 'OIT.',
  'Quartas de final': 'QUA.',
  'Playoffs': 'PLAY.',
};
/** Para o calendário do celular. */
export const faseCurta = fase => FASE_CURTA[fase] || parseInt(fase) + 'ª';

// ---- desfecho do mata-mata, só no jogo que decidiu

export const TROFEU =
  '<svg viewBox="0 0 24 24" width="1.15em" height="1.15em" fill="none" stroke="currentColor" stroke-width="2.2" ' +
  'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M7 3h10v7a5 5 0 0 1-10 0z" fill="currentColor"/>' +
  '<path d="M7 5H3v1.5A4.5 4.5 0 0 0 7.5 11M17 5h4v1.5a4.5 4.5 0 0 1-4.5 4.5M12 15v4M8 21h8"/></svg>';

export const DESFECHOS = {
  C: { classe: 'ok', texto: 'Classificado', marca: '✓' },
  X: { classe: 'no', texto: 'Eliminado', marca: '✕' },
  T: { classe: 'tf', texto: 'Campeão', marca: TROFEU },
  W: { classe: 'no', texto: 'Vice-campeão', marca: '✕' },
};

function donoDoTitulo(jogo) {
  if (jogo.c == 'Carioca') {
    if (/TG$/.test(jogo.f)) return 'da Taça Guanabara';
    if (/TR$|Taça Rio$/.test(jogo.f)) return 'da Taça Rio';
    return 'do Carioca';
  }
  return 'da ' + jogo.c;
}
/** "Classificado" ou "Vice-campeão da Copa do Brasil". */
export function textoDoDesfecho(jogo) {
  const { texto } = DESFECHOS[jogo.k];
  return jogo.k == 'T' || jogo.k == 'W' ? texto + ' ' + donoDoTitulo(jogo) : texto;
}
