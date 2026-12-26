// "Conflitos de datas" e "Datas apertadas": jogos e datas previstas que não cabem, ou que só cabem em parte dos dias,
// com o intervalo mínimo entre partidas.

import { INTERVALO_MINIMO } from '../calculos/conflitos.js';
import { dataCurta, MESES } from '../nucleo/datas.js';
import { enderecoDoJogo } from '../nucleo/endereco.js';
import { confronto, faseCompleta, intervaloDeDatas } from '../nucleo/jogo.js';
import { esc } from '../nucleo/textos.js';
import { pontoDoCampeonato, provisorio } from '../pecas/linhas.js';
import { enderecoDoCalendario } from './calendario-endereco.js';
import { botaoDeExplicacao, explicacao } from '../pecas/explicacao.js';

/** Os do ano que está na tela, em qualquer mês. */
export function quadroDosConflitos(conflitos, ano) {
  const doAno = conflitos.filter(({ antes, apertado }) => !apertado && antes.d.startsWith(ano));
  const texto =
    `A CBF exige ${INTERVALO_MINIMO} horas entre dois jogos, e nestas datas não dá. ` +
    'Se um deles é da Conmebol, ela costuma adiar o do Brasileirão.';
  return quadro('conflitos', `Conflitos de datas em ${ano}`, texto, doAno);
}

/** São muitas no ano: só as do mês que está na tela. */
export function quadroDosApertados(conflitos, mes) {
  const doMes = conflitos.filter(
    ({ antes, depois, apertado }) => apertado && [antes, depois].some(jogo => jogo.d.startsWith(mes)),
  );
  const texto = `Os dias ainda não foram definidos, e nem toda combinação deixa ${INTERVALO_MINIMO} horas entre os jogos.`;
  return quadro('apertados', `Datas apertadas em ${MESES[+mes.slice(5) - 1].toLowerCase()}`, texto, doMes);
}

/** A regra vem antes da lista: sem ela, os avisos não se explicam. */
function quadro(id, titulo, texto, pares) {
  if (!pares.length) return '';
  return [
    `<section class="card" id="${id}"><h2>${titulo}${botaoDeExplicacao(id)}</h2>${explicacao(id, texto)}`,
    `<div class="cxs">${pares.map(parDeJogos).join('')}</div></section>`,
  ].join('');
}

function parDeJogos(par) {
  const { antes, depois, apertado } = par;
  // jogo marcado vem antes de data prevista
  const jogos = [antes, depois].sort((a, b) => (a.pj || 0) - (b.pj || 0));
  const aviso = apertado ? diasQueNaoCabem(par) : distancia(par);
  return `<div class="cx"><h3${apertado ? '' : ' class="al"'}>${aviso}</h3>${jogos.map(linhaDoJogo).join('')}</div>`;
}

/** Com 2 dias de distância, só um par de dias não serve: o último de um com o primeiro do outro. */
function diasQueNaoCabem({ antes, depois, minimo }) {
  if (minimo < 2) return 'Só parte dos dias serve';
  return `Se jogar ${dataCurta(intervaloDeDatas(antes)[1])}, não joga ${dataCurta(intervaloDeDatas(depois)[0])}`;
}

function distancia({ minimo, maximo, horas }) {
  if (horas != null && maximo) return `Só ${Math.floor(horas)} horas de intervalo`;
  const folgas = ['No mesmo dia', 'Em dias seguidos', 'Só 1 dia de folga'];
  if (minimo == maximo) return folgas[maximo];
  return `${folgas[minimo]} ou ${maximo == 1 ? 'em dias seguidos' : `com ${minimo ? '' : 'até '}1 dia de folga`}`;
}

/** Data à esquerda. À direita, o confronto e, embaixo, o campeonato com a rodada. */
function linhaDoJogo(jogo) {
  const [inicio, fim] = intervaloDeDatas(jogo);
  const dias = dataCurta(inicio) + (inicio == fim ? '' : `<br>a ${dataCurta(fim)}`);
  const titulo = jogo.pj
    ? '<span class="prv">Adversário a definir</span>'
    : `<a class="k" href="#${enderecoDoJogo(jogo)}">${confronto(jogo)}</a>`;
  return [
    `<div class="t"><a class="n" href="${enderecoDoCalendario('mes', jogo.d, {})}">${provisorio(jogo.pj || jogo.j, dias)}</a>`,
    `<span><b>${titulo}</b><span class="mut">${pontoDoCampeonato(jogo.c)}${esc(jogo.c)}, ${esc(faseCompleta(jogo))}`,
    `${jogo.se ? ', se avançar' : ''}</span></span></div>`,
  ].join('');
}
