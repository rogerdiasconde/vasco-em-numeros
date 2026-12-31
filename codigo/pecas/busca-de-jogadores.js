// Campo que procura pelo nome nas três abas de Jogadores. As linhas já estão na página: a busca só mostra e esconde.

import { tela } from '../nucleo/endereco.js';
import { $, plural, simplificar } from '../nucleo/textos.js';

const CABEM_SEM_BUSCA = 12;
const TABELAS = '#m section[data-limite]';

/** Atributo da linha que passa do limite, enquanto ninguém busca. */
export const escondida = (i, limite) => (i >= tela[limite] ? ' hidden' : '');

/** O mesmo campo das outras listas (#bs), com o número de pessoas ao lado (#bn). Com um nome já buscado, aparece sempre. */
export function campoDeJogadores(quantos) {
  if (quantos <= CABEM_SEM_BUSCA && !history.state?.q) return '';
  return [
    '<div class="bs"><input id="bs" type="search" autocomplete="off" enterkeyhint="search" ',
    'placeholder="Buscar jogador" aria-label="Buscar jogador">',
    `<span class="mut" id="bn" role="status">${quantos} no total</span></div>`,
  ].join('');
}

export const temBuscaDeJogadores = () => !!$('#bs') && !!$(TABELAS);

/** Sem nada escrito, volta ao começo da lista. A tabela sem ninguém some, e o lugar do artilheiro não muda. */
export function filtrarJogadores() {
  const busca = simplificar($('#bs').value);
  let total = 0;
  let achados = 0;
  for (const secao of document.querySelectorAll(TABELAS)) {
    const linhas = [...secao.querySelectorAll('.t:not(.h)')];
    linhas.forEach((linha, i) => {
      linha.hidden = busca
        ? !simplificar(linha.querySelector('.k').textContent).includes(busca)
        : i >= tela[secao.dataset.limite];
    });
    const nesta = busca ? linhas.filter(linha => !linha.hidden).length : linhas.length;
    total += linhas.length;
    achados += nesta;
    secao.hidden = !nesta;
    const mostrarMais = secao.querySelector('.pe');
    if (mostrarMais) mostrarMais.hidden = !!busca;
  }
  $('#bn').textContent = !busca
    ? `${total} no total`
    : achados ? plural(achados, 'encontrado', 'encontrados') : 'Nenhum encontrado. Confira o nome.';
}
