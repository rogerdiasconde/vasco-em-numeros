// "Conflitos de datas": jogos e datas previstas que não cabem com o intervalo mínimo entre partidas.

import { INTERVALO_MINIMO } from '../calculos/conflitos.js';
import { dataCurta } from '../nucleo/datas.js';
import { enderecoDoJogo } from '../nucleo/endereco.js';
import { confronto, faseCompleta, intervaloDeDatas } from '../nucleo/jogo.js';
import { esc, plural } from '../nucleo/textos.js';
import { pontoDoCampeonato, provisorio, tabela } from '../pecas/linhas.js';
import { enderecoDoCalendario } from './calendario-endereco.js';

/** Os do ano que está na tela, em qualquer mês. */
export function quadroDosConflitos(conflitos, ano) {
  const doAno = conflitos.filter(({ antes }) => antes.d.startsWith(ano));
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

function linhaDoConflito({ antes, depois, minimo, maximo, horas }) {
  // jogo marcado vem antes de data prevista
  const [um, outro] = [antes, depois].sort((a, b) => (a.pj || 0) - (b.pj || 0));
  return (
    `<div class="t cx"><span class="al">${distancia(minimo, maximo, horas)}</span>` +
    `<span>${descrever(um)}</span><span>${descrever(outro)}</span></div>`
  );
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
