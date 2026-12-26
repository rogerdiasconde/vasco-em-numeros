// Blocos que várias páginas usam.

import { maiorSequencia, somar, TIPOS_DE_SEQUENCIA } from '../calculos/retrospecto.js';
import { estadiosJuntos, estadiosNoMesmoLugar, jogos } from '../nucleo/dados.js';
import { MESES } from '../nucleo/datas.js';
import { comFiltro, endereco, filtros, listaDoFiltro, NOME_DA_LISTA, semFiltros } from '../nucleo/endereco.js';
import { $, esc, juntarComE, plural, porcento, slug } from '../nucleo/textos.js';
import { linkDaData, tabela } from './linhas.js';

/** Caixa com título, valor e detalhe, como as do próximo jogo. */
export const caixa = (titulo, valor, detalhe = '', classe = '') =>
  `<div class="hb ${classe}"><span>${titulo}</span>${valor}${detalhe ? `<em>${detalhe}</em>` : ''}</div>`;

/** Quadros em uma grade de quatro colunas. "largos" é quantos já ocupam duas. A sobra diz ao estilo como fechar a última fileira. */
export function gradeDeQuadros(caixas, largos = 0) {
  const lugares = caixas.length + largos;
  const sobra = lugares % 4 == 1 && caixas.length < 5 ? 'um' : lugares % 4;
  return `<section class="card pn"><div class="hq hqc" data-sobra="${sobra}">${caixas.join('')}</div></section>`;
}

/** Linha com jogos, vitórias, empates, derrotas, gols e aproveitamento. Cada número abre os jogos dele. */
export function numerosGerais(lista, base = filtros) {
  const soma = somar(lista);
  const semResultado = semFiltros(base, 's', 'g');
  const numero = (valor, texto, filtrosDoLink) =>
    valor
      ? `<a href="${endereco('jogos', filtrosDoLink)}"><b>${valor}</b><span>${texto}</span></a>`
      : `<div><b>0</b><span>${texto}</span></div>`;
  return [
    '<div class="sw"><div class="st">',
    numero(soma.J, 'Jogos', base),
    numero(soma.V, 'Vitórias', { ...semResultado, s: 'V' }),
    numero(soma.E, 'Empates', { ...semResultado, s: 'E' }),
    numero(soma.D, 'Derrotas', { ...semResultado, s: 'D' }),
    numero(soma.gp, 'Gols feitos', { ...base, g: 'Gols pró' }),
    numero(soma.gc, 'Gols sofridos', { ...base, g: 'Gols contra' }),
    `<div><b>${soma.ap}</b><span>Aproveit.</span></div></div></div>`,
  ].join('');
}

/** Barra de vitórias, empates e derrotas. */
export function barraDeResultados(soma) {
  if (!soma.J) return '';
  const partes = [
    ['bv', soma.V],
    ['be', soma.E],
    ['bd', soma.D],
  ]
    .filter(([, valor]) => valor)
    .map(([classe, valor]) => `<i class="${classe}" style="flex:${valor}"></i>`);
  const leitura = juntarComE([
    plural(soma.V, 'vitória', 'vitórias'),
    plural(soma.E, 'empate', 'empates'),
    plural(soma.D, 'derrota', 'derrotas'),
  ]);
  return `<div class="vb" role="img" aria-label="${leitura}">${partes.join('')}</div>`;
}

/** A mesma barra, com os números embaixo. Eles abrem os jogos com os filtros de "base". */
export function barraComLegenda(soma, base) {
  if (!soma.J) return '';
  const itens = [
    ['V', 'bv', 'vitória'],
    ['E', 'be', 'empate'],
    ['D', 'bd', 'derrota'],
  ].map(([resultado, classe, nome]) => {
    const valor = soma[resultado];
    const texto =
      `<i class="${classe}"></i><b>${valor}</b> ` + `${valor == 1 ? nome : nome + 's'}, ${porcento(valor, soma.J)}`;
    return valor ? `<a href="${endereco('jogos', { ...base, s: resultado })}">${texto}</a>` : `<span>${texto}</span>`;
  });
  return `${barraDeResultados(soma)}<div class="vl">${itens.join('')}</div>`;
}

/** Quando só há um filtro: volta para a lista dele. Na temporada, também anterior e seguinte. */
export function trilha() {
  const [filtro, ...outros] = Object.keys(filtros);
  const lista = listaDoFiltro(filtro);
  if (outros.length || !lista) return '';
  if (filtro != 't') return `<nav class="mg"><a href="#${lista}">‹ ${NOME_DA_LISTA[filtro]}</a></nav>`;
  const anos = [...new Set(jogos.map(jogo => jogo.t))];
  const i = anos.indexOf(filtros.t);
  const anterior = anos[i - 1];
  const seguinte = anos[i + 1];
  return [
    `<nav class="mg"><a href="#${lista}">Todas as temporadas</a>`,
    anterior ? `<a href="${endereco('', { t: anterior })}">‹ ${anterior}</a>` : '',
    seguinte ? `<a href="${endereco('', { t: seguinte })}">${seguinte} ›</a>` : '',
    '</nav>',
  ].join('');
}

// ---- atalhos do alto da página ("Nesta página"), feitos com os títulos dos blocos

/** Onde fica a barra. Quem a preenche é montarAtalhos, com a página já na tela. */
export const barraDeAtalhos = () => '<nav class="ir" aria-label="Nesta página"></nav>';

/** Começo do título e nome no atalho. Na página de futuros, o nome é o mês. */
const ATALHOS = [
  [/^Jogos em que marcou pelo/, 'Jogos'],
  [/^Jogos em que marcou contra/, 'Contra o Vasco'],
  [/^Jogos com cartão/, 'Amarelos'],
  [/^Gols por/, 'Gols'],
  [/^Disputas de pênaltis no gol/, 'Disputas'],
  [/^Pênaltis em|^Pênaltis perd/, 'Pênaltis'],
  [/^Expulsões/, 'Expulsões'],
  [/^Aguardando/, 'Aguardando'],
  ...MESES.map(mes => [new RegExp(`^${mes} de `), mes]),
  [/^Retrospectiva/, 'Resumo'],
  [/^Maiores (v|d)|^Jogos com/, 'Jogos'],
  [/^Maiores s/, 'Sequências'],
  [/^Temporadas/, 'Temporadas'],
  [/^Último|^Edição de|^Próximos/, 'Jogos'],
  [/^Edição por/, 'Edições'],
  [/^Tabus/, 'Tabus'],
  [/^Gráficos|^Jogo a jogo|^Posição/, 'Gráficos'],
  [/^Artilheiros|^Mais gols em|^Três gols/, 'Gols'],
  [/^Por /, 'Detalhes'],
  [/^Comparar/, 'Comparar'],
];

export function montarAtalhos() {
  const barra = $('nav.ir');
  if (!barra) return;
  const nomes = [];
  const botoes = [];
  for (const bloco of document.querySelectorAll('#m section.card')) {
    const titulo = bloco.querySelector('h2')?.textContent || '';
    const [, nome] = ATALHOS.find(([comeco]) => comeco.test(titulo)) || [];
    if (!nome || nomes.includes(nome)) continue;
    bloco.id ||= 's-' + slug(nome);
    nomes.push(nome);
    botoes.push(`<button data-ir="${bloco.id}">${nome}</button>`);
  }
  // com um ou dois blocos, a barra não ajuda
  barra.hidden = nomes.length < 3;
  barra.innerHTML = barra.hidden ? '' : botoes.join('');
}

/** Maracanã antigo e novo, por exemplo: são estádios diferentes no mesmo lugar. */
export function avisoMesmoLugar() {
  const estadio = filtros.e;
  const juntos = estadiosJuntos[estadio];
  const par = juntos || estadiosNoMesmoLugar.find(nomes => nomes.includes(estadio));
  if (!par) return '';
  const link = (nome, texto = esc(nome)) => `<a href="${comFiltro('e', nome)}">${texto}</a>`;
  const texto = juntos
    ? `Dois estádios no mesmo lugar: ${link(par[0])} e ${link(par[1])}.`
    : `No mesmo lugar: ${link(par.find(nome => nome != estadio))}. ${link(par.join(' e '), 'Ver os dois juntos')}.`;
  return `<p class="mut mesmoe">${texto}</p>`;
}

/** "atual" diz se uma sequência que chega ao último jogo ainda está em andamento. */
export function tabelaDeSequencias(lista, atual) {
  const linhas = TIPOS_DE_SEQUENCIA.map(([nome, condicao]) => {
    const { tamanho, primeiro, ultimo, vezes } = maiorSequencia(lista, condicao);
    if (!tamanho) return '';
    const periodo = (tamanho > 1 ? linkDaData(primeiro) + ' a ' : '') + linkDaData(ultimo);
    let nota = '';
    if (atual && ultimo == lista.at(-1)) nota = ' <em>em andamento</em>';
    else if (vezes > 1) nota = ` <em>(última de ${vezes})</em>`;
    return `<div class="t rs3"><b>${nome}</b><span>${tamanho}</span><span>${periodo}${nota}</span></div>`;
  });
  return tabela(
    '<div class="t rs3 h"><span></span><span>Jogos</span><span>Do primeiro ao último</span></div>',
    linhas.join(''),
  );
}
