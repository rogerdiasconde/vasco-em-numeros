// Aviso no lugar de uma conta que ficaria errada, porque um arquivo não carregou ou ainda não chegou.

import { lancesACaminho } from '../nucleo/dados.js';

/** Recarrega a página. O endereço guarda a tela e os filtros. */
export const TENTAR_DE_NOVO = '<button class="go" id="rec">Tentar de novo</button>';

/** "os gols" vira "Não consegui carregar os gols.", com o botão, ou "Carregando os gols…". */
export const avisoDeFalta = oQue =>
  lancesACaminho
    ? `<div><p role="status">Carregando ${oQue}…</p></div>`
    : `<div><p>Não consegui carregar ${oQue}.</p>${TENTAR_DE_NOVO}</div>`;
