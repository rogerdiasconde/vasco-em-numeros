// Cartões na página do jogo. O tipo vai escrito: a cor sozinha não basta.

import { ehTecnico } from '../calculos/cartoes.js';
import { nomeDaPessoa } from '../nucleo/dados.js';
import { endereco, enderecoDoJogador } from '../nucleo/endereco.js';
import { esc } from '../nucleo/textos.js';
import { tabela } from './linhas.js';

/** O amarelo comum não precisa de texto: a cor e o nome para o leitor de tela bastam. */
export const TIPO_DO_CARTAO = { A: '', S: 'segundo amarelo', D: 'vermelho direto' };
const QUANDO = { intervalo: 'no intervalo', 'pós-jogo': 'depois do jogo' };

const marcaDoCartao = tipo =>
  `<i class="ct1 ${tipo == 'A' ? 'am' : 'vm'}" role="img" aria-label="${tipo == 'A' ? 'Amarelo' : 'Vermelho'}"></i>`;

/** Página do jogador ou, no caso do técnico, os jogos dele. */
export const linkDaPessoa = (codigo, base = {}) => {
  const nome = nomeDaPessoa(codigo);
  return ehTecnico(codigo) ? endereco('', { ...base, n: nome }) : enderecoDoJogador(codigo, base);
};

/** "76'", "45+2'", "no intervalo" ou vazio, quando nenhuma fonte dá o minuto. */
export const quandoFoi = ({ m, x, q }) => (m ? `${m}${x ? '+' + x : ''}'` : QUANDO[q] || '');

export function quadroDosCartoes(jogo) {
  if (!jogo.cartoes) return '';
  const linhas = jogo.cartoes.map(cartao => {
    const detalhes = [
      ehTecnico(cartao.p) && 'técnico',
      TIPO_DO_CARTAO[cartao.k],
      !cartao.m && quandoFoi(cartao),
    ].filter(Boolean);
    return [
      `<div class="t crt"><span>${cartao.m ? quandoFoi(cartao) : ''}</span>${marcaDoCartao(cartao.k)}`,
      `<span><a href="${linkDaPessoa(cartao.p)}">${esc(nomeDaPessoa(cartao.p))}</a>`,
      `${detalhes.length ? ` <small>${detalhes.join(', ')}</small>` : ''}</span></div>`,
    ].join('');
  });
  return `<section class="card"><h2>Cartões <small>do Vasco</small></h2>${tabela('', linhas.join(''))}</section>`;
}
