// Até onde o Vasco foi em cada campeonato.

import { somar } from './retrospecto.js';
import { classificacao, posicaoNaSerieB, realizados, vagas } from '../nucleo/dados.js';
import { emCasa, nomeDaRodada } from '../nucleo/jogo.js';
import { juntarComE } from '../nucleo/textos.js';

export const ULTIMA_RODADA = 38;

/** Da mais importante para a menos. */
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
};

/** Posição e pontos do Vasco em uma rodada do Brasileirão. */
export const naRodada = (temporada, rodada) => classificacao.find(p => p.t == temporada && p.r == rodada);
export const temporadasNaSerieA = () => [...new Set(classificacao.map(p => p.t))].sort();
/** Conta todos os jogos das rodadas 1 a N, mesmo os adiados. */
export const somarAteRodada = (temporada, rodada) =>
  somar(realizados.filter(jogo => jogo.c == 'Brasileirão' && jogo.t == temporada && +jogo.f <= rodada));

export const ehPontosCorridos = campeonato => campeonato == 'Brasileirão' || campeonato == 'Série B';
export const posicaoFinal = (campeonato, temporada) =>
  campeonato == 'Série B' ? posicaoNaSerieB[temporada] : naRodada(temporada, ULTIMA_RODADA)?.pos;

/** Os arquivos de posições podem não ter carregado. */
export const temPosicoes = campeonato =>
  campeonato == 'Série B' ? Object.keys(posicaoNaSerieB).length > 0 : classificacao.length > 0;

export const temVagas = () => Object.keys(vagas).length > 0;

/** Média da última posição com vaga. O torneio é "libertadores" ou "sulAmericana". */
export function mediaDeVaga(torneio) {
  const posicoes = Object.values(vagas)
    .map(vaga => vaga[torneio])
    .filter(Boolean);
  return Math.round(posicoes.reduce((a, b) => a + b, 0) / posicoes.length);
}

/**
 * Campanha em um campeonato: { ordem, texto, sigla, campeao }.
 * Quanto menor a ordem, melhor. Serve para achar a melhor campanha.
 */
export function campanha(campeonato, temporada) {
  if (ehPontosCorridos(campeonato)) return campanhaPorPontos(posicaoFinal(campeonato, temporada));
  const jogos = realizados.filter(jogo => jogo.c == campeonato && jogo.t == temporada);
  return campeonato == 'Carioca' ? campanhaNoCarioca(jogos) : campanhaEmCopa(jogos);
}

const SEM_POSICAO = 99;

function campanhaPorPontos(posicao) {
  if (!posicao) return { ordem: SEM_POSICAO, texto: '–', sigla: '–' };
  const campeao = posicao == 1;
  return { ordem: posicao, texto: campeao ? 'Campeão' : posicao + 'º lugar', sigla: posicao + 'º', campeao };
}

function campanhaNaFase(jogo, ordem, fase) {
  if (jogo.k == 'T') return { ordem: -1, texto: 'Campeão', sigla: '', campeao: true };
  if (jogo.k == 'W') return { ordem, texto: 'Vice-campeão', sigla: 'VICE' };
  return { ordem, texto: fase, sigla: FASE_EM_POUCAS_LETRAS[fase] || fase.replace(' fase', 'F') };
}

/** Venceu a decisão? Vale o placar somado dos jogos e, se igual, os pênaltis do último. */
function venceuDecisao(decisao) {
  const { gp, gc } = somar(decisao);
  if (gp != gc) return gp > gc;
  const [vasco, adversario] = (decisao.at(-1).p || '0x0').split('x').map(Number);
  return vasco > adversario;
}

/** Até onde foi em uma taça do Carioca. Título de taça não é título do campeonato. */
function campanhaNaTaca(jogos, jogo, ordem) {
  const nome = /Rio/.test(jogo.rd) ? 'Rio' : 'Guanabara';
  const emPoucasLetras = nome == 'Rio' ? 'T.\u00a0RIO' : 'T.\u00a0GUA';
  if (jogo.rd.startsWith('Semifinal')) return { ordem, texto: jogo.rd, sigla: 'SEMI ' + emPoucasLetras };
  const venceu = venceuDecisao(jogos.filter(outro => outro.rd == jogo.rd));
  return {
    ordem,
    texto: `${venceu ? 'Campeão' : 'Vice-campeão'} da Taça ${nome}`,
    sigla: (venceu ? 'CAMP. ' : 'VICE ') + emPoucasLetras,
  };
}

// No Carioca, a fase final do campeonato vale mais do que a de uma taça (Guanabara ou Rio).
function campanhaNoCarioca(jogos) {
  for (const fase of ['Final', 'Semifinal', 'Quartas de final']) {
    const jogo = jogos.findLast(j => j.f == fase);
    if (jogo) return campanhaNaFase(jogo, ORDEM_DAS_FASES.indexOf(fase), fase);
  }
  for (const [fase, ordem] of [
    ['Final', 20],
    ['Semifinal', 21],
  ]) {
    const jogo = jogos.findLast(j => j.rd.startsWith(fase + ' da Taça'));
    if (jogo) return campanhaNaTaca(jogos, jogo, ordem);
  }
  return { ordem: 30, texto: 'Primeira fase', sigla: '1ª F' };
}

function campanhaEmCopa(jogos) {
  let melhor = SEM_POSICAO;
  let decisivo;
  for (const jogo of jogos) {
    const ordem = ORDEM_DAS_FASES.indexOf(faseDaCopa(jogo));
    if (ordem < 0 || ordem > melhor) continue;
    melhor = ordem;
    decisivo = jogo;
  }
  // o conferidor recusa fase fora da lista. Se uma passar, o resto da página continua de pé
  if (!decisivo) return { ordem: SEM_POSICAO, texto: 'Fase não identificada', sigla: '–' };
  return campanhaNaFase(decisivo, melhor, ORDEM_DAS_FASES[melhor]);
}
// fase só com número é rodada da fase de grupos
const faseDaCopa = jogo => (/^\d+$/.test(jogo.f) ? 'Fase de grupos' : nomeDaRodada(jogo.f));

/** Da mais nova à mais antiga. */
export const anosDisputados = campeonato =>
  [...new Set(realizados.filter(jogo => jogo.c == campeonato).map(jogo => jogo.t))].sort((a, b) => b - a);

/** { texto: 'Vice-campeão', anos: '2011 e 2025' }. Nada, se faltam as posições ou as fases. */
export function melhorCampanha(campeonato) {
  const todas = anosDisputados(campeonato).map(ano => ({ ano, ...campanha(campeonato, ano) }));
  const melhor = Math.min(...todas.map(c => c.ordem));
  if (melhor == SEM_POSICAO) return null;
  const iguais = todas.filter(c => c.ordem == melhor);
  return { texto: iguais[0].texto, anos: juntarComE(iguais.map(c => c.ano).reverse()) };
}

// no Carioca, igualdade em que valeu a campanha na Taça Guanabara, segundo o noticiário da época
// (final de 2014 e semifinal da Taça Rio de 2021). Sem fonte, um caso novo fica sem o motivo
const DECIDIDOS_PELA_CAMPANHA = ['2014', '2021'];

/** Os dois jogos de um mata-mata de ida e volta, já disputados. Nada, nos outros casos. */
export function idaEVolta(jogo) {
  const dupla = realizados.filter(o => o.a == jogo.a && o.t == jogo.t && o.c == jogo.c && o.f == jogo.f);
  if (dupla.length != 2) return null;
  const [ida, volta] = dupla;
  const { gp, gc } = somar(dupla);
  const foraVasco = emCasa(ida) ? volta.gp : ida.gp;
  const foraAdversario = emCasa(ida) ? ida.gc : volta.gc;
  let desempate = '';
  if (gp == gc && volta.p) desempate = 'pênaltis';
  else if (gp == gc && jogo.c == 'Carioca') desempate = DECIDIDOS_PELA_CAMPANHA.includes(jogo.t) ? 'melhor campanha' : '';
  else if (gp == gc && foraVasco != foraAdversario) desempate = 'gols fora de casa';
  return { ida, volta, gp, gc, desempate };
}
