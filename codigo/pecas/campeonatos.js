// Campanhas, edições e posições.

import { anosDisputados, campanha, ULTIMA_RODADA } from '../calculos/campanha.js';
import { somar } from '../calculos/retrospecto.js';
import { classificacao, realizados } from '../nucleo/dados.js';
import { endereco } from '../nucleo/endereco.js';
import { TROFEU } from '../nucleo/jogo.js';
import { compridoOuCurto, numeroComLink, rodadaComCurta, tabela } from './linhas.js';

export function campanhaHtml(campeonato, temporada) {
  const { texto, campeao } = campanha(campeonato, temporada);
  if (campeao) return `<span class="tf">${TROFEU}</span> ${texto}`;
  return rodadaComCurta(texto.replace('Vice-campeão da', 'Vice da'))
    .replace('Primeira fase', compridoOuCurto('Primeira fase', '1ª fase'))
    .replace('Vice-campeão', compridoOuCurto('Vice-campeão', 'Vice'));
}

const CABECALHO_DAS_EDICOES =
  '<div class="t edt h"><span>Ano</span><span>Campanha</span><span>J</span><span>V</span><span>E</span><span>D</span>' +
  '<span class="gx">GP</span><span class="gx">GC</span><span>Aprov.</span></div>';

/** Uma linha para cada ano em que o Vasco jogou o campeonato. */
export function tabelaDeEdicoes(campeonato) {
  const linhas = anosDisputados(campeonato).map(ano => {
    const soma = somar(realizados.filter(jogo => jogo.c == campeonato && jogo.t == ano));
    const edicao = { c: campeonato, t: ano };
    const gols = (valor, tipo) =>
      valor
        ? `<a class="n gx" href="${endereco('jogos', { ...edicao, g: tipo })}">${valor}</a>`
        : '<span class="gx">0</span>';
    return [
      `<div class="t edt"><a class="k" href="${endereco('', edicao)}">${ano}</a>`,
      `<span title="${campanha(campeonato, ano).texto}">${campanhaHtml(campeonato, ano)}</span>`,
      numeroComLink(soma.J, edicao),
      ...['V', 'E', 'D'].map(resultado => numeroComLink(soma[resultado], { ...edicao, s: resultado })),
      gols(soma.gp, 'Gols pró') + gols(soma.gc, 'Gols contra'),
      `<span>${soma.ap}</span></div>`,
    ].join('');
  });
  return tabela(CABECALHO_DAS_EDICOES, linhas.join(''));
}

const faixaDaPosicao = posicao => (posicao <= 4 ? 'g4' : posicao >= 17 ? 'z4' : '');

/** Posição do Vasco em uma rodada do Brasileirão, em cada ano. */
export function posicoesNaRodada(rodada) {
  const posicoes = classificacao.filter(p => p.r == rodada).sort((a, b) => b.t - a.t);
  if (!posicoes.length) return '';
  const melhor = posicoes.reduce((a, b) => (b.pos < a.pos ? b : a));
  const titulo = rodada == ULTIMA_RODADA ? 'Posição final' : `Posição na ${rodada}ª rodada`;
  const anos = posicoes.map(({ t, pos, pts }) => {
    const link = endereco('', { t, c: 'Brasileirão' });
    return `<a class="${faixaDaPosicao(pos)}" href="${link}"><span>${t}</span><b>${pos}º</b><em>${pts} pts</em></a>`;
  });
  return [
    `<section class="card"><h2>${titulo}, ano a ano</h2><div class="pz">${anos.join('')}</div>`,
    '<p class="vl lgd"><span><i class="g4i"></i>G-4</span><span><i class="z4i"></i>Rebaixamento</span>',
    `<span class="mut">Melhor: ${melhor.pos}º em ${melhor.t}</span></p></section>`,
  ].join('');
}
