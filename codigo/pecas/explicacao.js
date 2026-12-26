// O "i" ao lado de um título: a explicação fica escondida e aparece embaixo dele, no toque.

import { $ } from '../nucleo/textos.js';

/** As abertas continuam abertas quando a tela é refeita ou trocada. Ao abrir o site de novo, voltam fechadas. */
const abertas = new Set();

const DESENHO =
  '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8.25"/><path d="M10 9.25v5M10 5.75v.5"/></svg>';

/** Vai dentro do título, no fim. "id" liga o botão ao texto. */
export const botaoDeExplicacao = id =>
  `<button class="inf" id="i-${id}" data-inf="${id}" aria-label="Explicação" aria-expanded="${abertas.has(id)}" ` +
  `aria-controls="x-${id}">${DESENHO}</button>`;

export const explicacao = (id, conteudo, classe = 'mut') =>
  `<div class="${classe} exp" id="x-${id}" ${abertas.has(id) ? '' : 'hidden'}>${conteudo}</div>`;

/** Não refaz a tela: só mostra ou esconde o texto. */
export function alternarExplicacao(id) {
  if (!abertas.delete(id)) abertas.add(id);
  $('#x-' + id).hidden = !abertas.has(id);
  $('#i-' + id).setAttribute('aria-expanded', abertas.has(id));
}
