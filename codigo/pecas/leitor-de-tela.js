// Tabelas para o leitor de tela: diz a coluna de cada número e a ordem escolhida. Não muda o que aparece.

const texto = elemento => elemento.textContent.trim();

/** Link ou botão não pode ser também a célula: ganha uma em volta, que o estilo ignora (.cel). */
function celula(elemento, papel) {
  let alvo = elemento;
  if (elemento.matches('a, button')) {
    alvo = document.createElement('span');
    alvo.className = 'cel';
    elemento.replaceWith(alvo);
    alvo.append(elemento);
  }
  alvo.setAttribute('role', papel);
  return alvo;
}

export function descreverLinha(linha) {
  linha.setAttribute('role', 'row');
  for (const item of [...linha.children]) celula(item, item.matches('.k') || item.querySelector('.k') ? 'rowheader' : 'cell');
}

function descreverTitulos(linha) {
  linha.setAttribute('role', 'row');
  for (const item of [...linha.children]) {
    const titulo = celula(item, 'columnheader');
    // "J" tem "Jogos" na dica, e o botão, "Ordenar por jogos". Sem texto, é o lugar na lista de artilheiros ou o nome nas outras
    const semTexto = !texto(item) && (linha.matches('.art') ? 'Lugar' : 'Nome');
    const nome = item.title.replace('Ordenar por ', '') || semTexto;
    if (nome) titulo.setAttribute('aria-label', nome);
    const seta = item.matches('[aria-current]') && item.querySelector('i');
    if (seta) titulo.setAttribute('aria-sort', texto(seta) == '▾' ? 'descending' : 'ascending');
  }
}

/** Só as tabelas de números com títulos. A de jogos se lê como frase. */
export function descreverTabelas() {
  for (const tabela of document.querySelectorAll('#m .tb')) {
    const titulos = tabela.querySelector(':scope > .h:not(.gm, .grp, .tot)');
    if (!titulos || titulos.hasAttribute('role')) continue;
    tabela.setAttribute('role', 'table');
    const nome = tabela.closest('section')?.querySelector('h2') || document.querySelector('#m h1');
    if (nome) tabela.setAttribute('aria-label', texto(nome));
    // os grupos já estão no nome de cada coluna: "defesas em disputas"
    tabela.querySelector(':scope > .grp')?.setAttribute('aria-hidden', 'true');
    descreverTitulos(titulos);
    tabela.querySelectorAll(':scope > .t:not([role], .grp)').forEach(descreverLinha);
  }
}
