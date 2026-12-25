// "Conflitos de datas" e "Datas apertadas": jogos e datas previstas que não cabem, ou que só cabem em parte dos dias,
// com o intervalo mínimo entre partidas.

import { INTERVALO_MINIMO } from '../calculos/conflitos.js';
import { dataCurta, MESES } from '../nucleo/datas.js';
import { enderecoDoJogo } from '../nucleo/endereco.js';
import { confronto, faseCompleta, intervaloDeDatas } from '../nucleo/jogo.js';
import { esc, plural } from '../nucleo/textos.js';
import { pontoDoCampeonato, provisorio, tabela } from '../pecas/linhas.js';
import { enderecoDoCalendario } from './calendario-endereco.js';

/** Os do ano que está na tela, em qualquer mês. */
export function quadroDosConflitos(conflitos, ano) {
  const doAno = conflitos.filter(({ antes, apertado }) => !apertado && antes.d.startsWith(ano));
  if (!doAno.length) return '';
  const nota =
    `Entre o fim de um jogo e o começo do outro, a CBF exige ${INTERVALO_MINIMO} horas. Quando as datas batem com ` +
    'as da Conmebol, a CBF costuma adiar o jogo do Brasileirão.';
  return [
    `<section class="card" id="conflitos"><h2>Conflitos de datas em ${ano}</h2>`,
    tabela('', doAno.map(linhaDoConflito).join('')),
    `<p class="mut" style="padding-top:10px">${nota}</p></section>`,
  ].join('');
}

/** São muitas no ano: só as do mês que está na tela. */
export function quadroDosApertados(conflitos, mes) {
  const doMes = conflitos.filter(
    ({ antes, depois, apertado }) => apertado && [antes, depois].some(jogo => jogo.d.startsWith(mes)),
  );
  if (!doMes.length) return '';
  const nota = `As ${INTERVALO_MINIMO} horas entre os jogos só cabem se a rodada não cair nos dias indicados.`;
  return [
    `<section class="card" id="apertados"><h2>Datas apertadas em ${MESES[+mes.slice(5) - 1].toLowerCase()}</h2>`,
    tabela('', doMes.map(linhaDoConflito).join('')),
    `<p class="mut" style="padding-top:10px">${nota}</p></section>`,
  ].join('');
}

function linhaDoConflito(par) {
  const { antes, depois, minimo, maximo, horas, apertado } = par;
  // jogo marcado vem antes de data prevista
  const [um, outro] = [antes, depois].sort((a, b) => (a.pj || 0) - (b.pj || 0));
  return (
    `<div class="t cx"><span class="${apertado ? '' : 'al'}">${apertado ? diasQueNaoCabem(par) : distancia(minimo, maximo, horas)}</span>` +
    `<span>${descrever(um)}</span><span>${descrever(outro)}</span></div>`
  );
}

/** Com 2 dias de distância, só um par de dias não serve: o último de um com o primeiro do outro. */
function diasQueNaoCabem({ antes, depois, minimo }) {
  if (minimo < 2) return 'Só cabe em parte dos dias';
  return `Não cabe ${dataCurta(intervaloDeDatas(antes)[1])} com ${dataCurta(intervaloDeDatas(depois)[0])}`;
}

function distancia(minimo, maximo, horas) {
  if (!maximo) return 'Mesmo dia';
  if (horas != null) return `Só ${Math.floor(horas)} horas de intervalo`;
  if (minimo == maximo) return maximo == 1 ? 'Dias seguidos' : 'Só 1 dia de folga';
  if (!minimo) return 'Pode ser no mesmo dia';
  return `De ${minimo} a ${plural(maximo, 'dia', 'dias')} de distância`;
}

function descrever(jogo) {
  const [inicio, fim] = intervaloDeDatas(jogo);
  const dias = inicio == fim ? dataCurta(jogo.d) : `${dataCurta(inicio)} a ${dataCurta(fim)}`;
  const data = `<a class="n" href="${enderecoDoCalendario('mes', jogo.d, {})}">${provisorio(jogo.pj || jogo.j, dias)}</a>`;
  const nome = `${pontoDoCampeonato(jogo.c)}<b>${esc(jogo.c)}</b>, ${esc(faseCompleta(jogo))}`;
  if (jogo.pj) return `${data} · ${nome}${jogo.se ? ' (se avançar)' : ''}`;
  return `${data} · ${nome}, <a class="n" href="#${enderecoDoJogo(jogo)}">${confronto(jogo)}</a>`;
}
