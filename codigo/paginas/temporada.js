// Retrospectiva: campanhas, mês a mês e sequências de um ano.

import { pontos, separar, somar } from '../calculos/retrospecto.js';
import { CAMPEONATOS, marcados } from '../nucleo/dados.js';
import { dataCompleta, MESES } from '../nucleo/datas.js';
import { endereco, enderecoDoJogo, filtros } from '../nucleo/endereco.js';
import { placar } from '../nucleo/jogo.js';
import { esc } from '../nucleo/textos.js';
import { tabelaDeSequencias } from '../pecas/blocos.js';
import { campanhaHtml } from '../pecas/campeonatos.js';
import { nomeComCurto, numeroComLink, tabela } from '../pecas/linhas.js';
import { fatos } from '../pecas/tabus-e-fatos.js';

export function retrospectiva(jogos) {
  const ano = filtros.t;
  const emAberto = marcados.some(jogo => jogo.t == ano);
  const resumo = [
    `<section class="card"><h2>Retrospectiva de ${ano}${emAberto ? ', até agora' : ''}</h2>`,
    tabelaDeCampanhas(jogos, ano) + '</section>',
  ].join('');
  if (jogos.length < 5) return resumo;
  return [
    resumo,
    `<div class="par">${mesAMes(jogos, ano)}<div class="col2"><section class="card"><h2>Sequências do ano</h2>`,
    `${tabelaDeSequencias(jogos, emAberto)}</section>${fatos(jogos)}</div></div>`,
  ].join('');
}

/** Até onde foi em cada campeonato do ano, com os números. */
export function tabelaDeCampanhas(jogos, ano) {
  const linhas = CAMPEONATOS.filter(c => jogos.some(jogo => jogo.c == c)).map(c => {
    const soma = somar(jogos.filter(jogo => jogo.c == c));
    const edicao = { t: ano, c };
    const emDisputa = marcados.some(jogo => jogo.t == ano && jogo.c == c);
    return [
      `<div class="t cpt"><a class="k" href="${endereco('', edicao)}">${nomeComCurto(c)}</a>`,
      `<span>${emDisputa ? 'Em disputa' : campanhaHtml(c, ano)}</span>${numeroComLink(soma.J, edicao)}`,
      ...['V', 'E', 'D'].map(resultado => numeroComLink(soma[resultado], { ...edicao, s: resultado })),
      `<span>${soma.ap}</span></div>`,
    ].join('');
  });
  return tabela(
    '<div class="t cpt h"><span>Campeonato</span><span>Campanha</span><span>J</span><span>V</span><span>E</span>' +
      '<span>D</span><span>Aprov.</span></div>',
    linhas.join(''),
  );
}

function mesAMes(jogos, ano) {
  const meses = [...separar(jogos, jogo => jogo.d.slice(0, 7))].map(([mes, lista]) => {
    const nome = MESES[+mes.slice(5) - 1];
    // a temporada de 2020, por exemplo, terminou no ano seguinte
    const doAno = mes.slice(0, 4) == ano;
    return { mes, lista, soma: somar(lista), nome: doAno ? nome : nome.slice(0, 3) + '/' + mes.slice(2, 4) };
  });
  const linhas = meses.map(({ mes, lista, soma, nome }) => {
    const quadradinhos = lista.map(jogo => {
      const dica = `${placar(jogo)}, ${dataCompleta(jogo.d)}, ${esc(jogo.c)}`;
      return `<a class="${jogo.s}" href="#${enderecoDoJogo(jogo)}" title="${dica}"></a>`;
    });
    return [
      `<div class="t mez"><a class="k" href="#calendario-mes-${mes}-01">${nome}</a>`,
      `<span class="mj">${quadradinhos.join('')}</span><span>${soma.J}</span><span>${soma.V}</span>`,
      `<span>${soma.E}</span><span>${soma.D}</span><span>${soma.ap}</span></div>`,
    ].join('');
  });
  const cabecalho =
    '<div class="t mez h"><span>Mês</span><span></span><span>J</span><span>V</span><span>E</span><span>D</span>' +
    '<span>Aprov.</span></div>';
  return [
    `<section class="card"><h2>Mês a mês</h2>${melhorEPior(meses)}`,
    tabela(cabecalho, linhas.join('')) + '</section>',
  ].join('');
}

/** Só entram meses com pelo menos 3 jogos. */
function melhorEPior(meses) {
  const media = mes => pontos(mes.soma) / mes.soma.J;
  const comparaveis = meses.filter(mes => mes.soma.J > 2);
  if (comparaveis.length < 2) return '';
  const melhor = comparaveis.reduce((a, b) => (media(b) > media(a) ? b : a));
  const pior = comparaveis.reduce((a, b) => (media(b) < media(a) ? b : a));
  if (media(melhor) == media(pior)) return '';
  const texto = mes => `${mes.nome.toLowerCase()}, com ${mes.soma.ap}`;
  return `<p class="mut">Melhor mês: ${texto(melhor)}. Pior: ${texto(pior)}.</p>`;
}
