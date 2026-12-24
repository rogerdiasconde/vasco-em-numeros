// O que a pessoa escolheu em "Rodada a rodada". A rodada vai no endereço (#rodadas-10); o resto vale enquanto o site estiver aberto.

import { ULTIMA_RODADA } from '../calculos/campanha.js';
import { trocarPagina } from '../nucleo/endereco.js';
import { guardarPreferencia, lerPreferencia } from '../nucleo/preferencias.js';

export let rodada = ULTIMA_RODADA;
export function escolherRodada(numero) {
  rodada = numero;
}

/** #rodadas, ou #rodadas-10 com a rodada escolhida. */
export const ehRodadas = pagina => /^rodadas(-\d+)?$/.test(pagina);

/** #rodadas-10. Trocar de rodada não cria outra tela no histórico. */
export const guardarRodadaNoEndereco = () => trocarPagina('rodadas-' + rodada);

/** Sem rodada no endereço, vale a última escolhida, e o endereço passa a dizer qual é. */
export function lerRodadaDoEndereco(pagina) {
  const numero = +/^rodadas-(\d+)$/.exec(pagina)?.[1];
  if (numero >= 1 && numero <= ULTIMA_RODADA) rodada = numero;
  else if (pagina != 'rodadas' || rodada != ULTIMA_RODADA) guardarRodadaNoEndereco();
}

/** 'pos' posição ou 'pts' pontos. */
export let medida = 'pos';
export function escolherMedida(qual) {
  medida = qual;
}

/** Posições mais comuns: 'r' só na rodada escolhida ou 't' em todas. */
export let periodo = 'r';
export function escolherPeriodo(qual) {
  periodo = qual;
}

export let mostraFaixas = lerPreferencia('faixas', true);
export function alternarFaixas() {
  mostraFaixas = !mostraFaixas;
  guardarPreferencia('faixas', mostraFaixas);
}

// ---- temporadas no gráfico, com a cor de cada uma (1 a 6): { 2025: 1, 2024: 2 }

const CORES = [1, 2, 3, 4, 5, 6];
export const MAXIMO_DE_TEMPORADAS = CORES.length;

export let corDaTemporada = null;
export const temporadasNoGrafico = () =>
  Object.keys(corDaTemporada).sort((a, b) => corDaTemporada[a] - corDaTemporada[b]);

/** Na primeira vez, as duas últimas temporadas. */
export function escolherPadrao(temporadas) {
  if (corDaTemporada) return;
  corDaTemporada = {};
  temporadas
    .slice(-2)
    .reverse()
    .forEach((temporada, i) => (corDaTemporada[temporada] = CORES[i]));
}

const corLivre = () => CORES.find(cor => !Object.values(corDaTemporada).includes(cor));

/** A nova fica com a cor da antiga. Sem antiga, entra mais uma. */
export function trocarTemporada(antiga, nova) {
  corDaTemporada[nova] = antiga ? corDaTemporada[antiga] : corLivre();
  if (antiga) delete corDaTemporada[antiga];
}

export function tirarTemporada(temporada) {
  delete corDaTemporada[temporada];
}
