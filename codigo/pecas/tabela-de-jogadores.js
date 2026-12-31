// Tabela de pessoas com números e ordem à escolha: goleiros, cobradores e cartões.

import { posicaoDe } from '../calculos/artilharia.js';
import { ordenar } from '../calculos/penaltis.js';
import { nomeDaPessoa } from '../nucleo/dados.js';
import { filtros, tela } from '../nucleo/endereco.js';
import { esc, juntarComE } from '../nucleo/textos.js';
import { escondida } from './busca-de-jogadores.js';
import { linkDaPessoa } from './cartoes.js';
import { compridoOuCurto, tabela } from './linhas.js';
import { botaoDeOrdem, ordemAtual } from './listas.js';

/**
 * "chave" identifica a tabela na ordem escolhida. "limite" é quem guarda, em "tela", quantas linhas aparecem.
 * Com "comBusca", as outras linhas também vão para a página, escondidas, para a busca achar.
 * "colunas": [título, título curto, nome por extenso, valor, texto na tela]. A do nome vem antes e não entra na lista.
 */
export function tabelaDeJogadores({
  chave, classe, quem, colunas, lista, desempate, limite, comTimes, comPosicao, comBusca, grupos = '',
}) {
  const { coluna, sentido } = ordemAtual(chave);
  const ordenada = ordenar(lista, coluna && colunas[coluna - 1][3], sentido, desempate);
  const cabecalho = colunas.map(([titulo, curto, nome], i) =>
    botaoDeOrdem(chave, i + 1, curto ? compridoOuCurto(titulo, curto) : titulo, nome),
  );
  const linhas = (comBusca ? ordenada : ordenada.slice(0, tela[limite])).map((jogador, i) => {
    const detalhe = (comTimes && !filtros.a && juntarComE(jogador.times)) || (comPosicao && posicaoDe(jogador.codigo));
    const celulas = colunas.map(([, , , valor, texto]) => `<span>${texto ? texto(jogador) : valor(jogador)}</span>`);
    return [
      `<div class="t ${classe}"${escondida(i, limite)}><span><a class="k" href="${linkDaPessoa(jogador.codigo, filtros)}">`,
      `${esc(nomeDaPessoa(jogador.codigo))}</a>${detalhe ? `<small>${esc(detalhe)}</small>` : ''}</span>${celulas.join('')}</div>`,
    ].join('');
  });
  const mostrarMais =
    lista.length > tela[limite]
      ? `<p class="pe"><button data-mais="${limite}" class="go">Mostrar mais 20</button></p>`
      : '';
  const alto = `<div class="t ${classe} h">${botaoDeOrdem(chave, 0, quem, 'nome')}${cabecalho.join('')}</div>`;
  return tabela(grupos + alto, linhas.join('')) + mostrarMais;
}
