// A tabela das listas: adversários, técnicos, estádios, temporadas.
// Ordenar, buscar e mostrar mais ficam em lista-na-tela.js.

import { campanha } from '../calculos/campanha.js';
import { separar } from '../calculos/retrospecto.js';
import { ESTADOS, jogos, lugarDe, lugarPorExtenso, marcados, realizados } from '../nucleo/dados.js';
import { atende, endereco, filtros, pagina, rotulo, semFiltros } from '../nucleo/endereco.js';
import { TROFEU } from '../nucleo/jogo.js';
import { esc } from '../nucleo/textos.js';
import { letraDaColuna, nomeComCurto, numeroComLink, tabela } from './linhas.js';

// ---- campanhas ao lado de cada ano, na página de temporadas

const CAMPANHAS_DO_ANO = [
  ['Brasileirão', 'Bras.'],
  ['Copa do Brasil', 'C. Br.'],
  ['Sul-Americana', 'Sul-A.'],
  ['Carioca', 'Car.'],
];
const mostraCampanhas = filtro => filtro == 't' && !Object.keys(filtros).length;

const campanhaCurta = ({ texto, campeao }) =>
  campeao
    ? `<span class="tf">${TROFEU}</span>`
    : texto
        .replace(' lugar', '')
        .replace(/ de final$/, '')
        .replace(/^(Semifinal|Vice-campeão|Campeão) da Taça /, 'T. ')
        .replace('Semifinal', 'Semi')
        .replace('Vice-campeão', 'Vice')
        .replace('Primeira fase', '1ª fase')
        .replace('Fase de grupos', 'Grupos')
        .replace('Guanabara', 'Guan<span class="gl">abara</span><span class="gs">.</span>');

function campanhasDoAno(ano) {
  const celulas = CAMPANHAS_DO_ANO.map(([campeonato, curto]) => {
    const daEdicao = jogo => jogo.t == ano && jogo.c == campeonato;
    if (!realizados.some(daEdicao)) return '<span class="cp4 nd">–</span>';
    const emDisputa = marcados.some(daEdicao);
    const resultado = campanha(campeonato, ano);
    const dica = `${esc(campeonato)} de ${ano}: ${emDisputa ? 'em disputa' : resultado.texto}`;
    return [
      `<a class="cp4" href="${endereco('', { t: ano, c: campeonato })}" title="${dica}">`,
      `<small>${curto}</small><span class="g">${emDisputa ? '–' : campanhaCurta(resultado)}</span></a>`,
    ].join('');
  });
  return celulas.join('');
}

// ---- tabela

function nomeNaLista(filtro, valor) {
  if (filtro != 'a' || pagina != 'adversarios') return nomeComCurto(rotulo(filtro, valor));
  const lugar = `<small class="og" title="${esc(lugarPorExtenso(valor))}">${esc(lugarDe(valor))}</small>`;
  return `<span class="nmo">${nomeComCurto(valor)}</span>${lugar}`;
}

function linhaDaLista(filtro, soma) {
  const { valor } = soma;
  const base = filtro == 'a' ? semFiltros(filtros, 'u') : filtros;
  const daLinha = { ...base, [filtro]: valor };
  const semResultado = semFiltros(daLinha, 's');
  const comCampanhas = mostraCampanhas(filtro) && pagina == 'temporadas';
  return [
    `<div class="t gr${comCampanhas ? ' g9' : ''}">`,
    `<a class="k" href="${endereco('', daLinha)}" title="${esc(rotulo(filtro, valor))}">${nomeNaLista(filtro, valor)}</a>`,
    numeroComLink(soma.J, daLinha),
    ...['V', 'E', 'D'].map(resultado => numeroComLink(soma[resultado], { ...semResultado, s: resultado })),
    `<span>${soma.ap}</span>${comCampanhas ? campanhasDoAno(valor) : ''}</div>`,
  ].join('');
}

const CABECALHO =
  [
  '<div class="t gr h"><span></span>',
  ...[
    ['J', 'Jogos'],
    ['V', 'Vitórias'],
    ['E', 'Empates'],
    ['D', 'Derrotas'],
  ].map(([letra, nome]) => `<span title="${nome}">${letraDaColuna(letra)}</span>`),
  '<span title="Aproveitamento">Aprov.</span></div>',
].join('');

/** Parte de uma lista, dentro de outra página. */
export const tabelaDaLista = (filtro, somas) =>
  tabela(CABECALHO, somas.map(soma => linhaDaLista(filtro, soma)).join(''));

/** A lista inteira, com botões para ordenar. */
export const listaCompleta = (filtro, somas) =>
  tabela(
    cabecalhoComOrdem(filtro),
    somas.map(soma => linhaDaLista(filtro, soma)).join('') + (filtro == 'a' ? '<div class="t gr h tot"></div>' : ''),
    'full',
  );

// ---- ordem: guardada para cada lista enquanto a aba do navegador estiver aberta, mesmo se recarregar. Coluna 0 é o nome. Sentido 1 é a seta para cima, -1 para baixo

const ordens = lerOrdens();
export const ordemDaLista = filtro => ordens[filtro];
/** Coluna que ordena a lista quando ela abre. Sem nada aqui, é a 1. */
const COLUNA_INICIAL = { t: 0, cartoes: 1, 'cartoes-tecnicos': 1, goleiros: 8, 'goleiros-contra': 3, cobradores: 3, 'cobradores-contra': 3 };
export const ordemAtual = filtro => ordens[filtro] || { coluna: COLUNA_INICIAL[filtro] ?? 1, sentido: -1 };

/** Tocar na mesma coluna inverte. */
export function ordenarPor(filtro, coluna) {
  const atual = ordemAtual(filtro);
  const inicial = coluna ? -1 : 1;
  ordens[filtro] = { coluna, sentido: atual.coluna == coluna ? -atual.sentido : inicial };
  try {
    sessionStorage.setItem('ordens', JSON.stringify(ordens));
  } catch (e) {}
}

/** Só aceita o que esta tela grava: uma coluna e um sentido. */
function lerOrdens() {
  try {
    const guardadas = Object.entries(JSON.parse(sessionStorage.getItem('ordens')) || {});
    const certa = ([, ordem]) => [0, 1, 2, 3, 4, 5, 6, 7, 8].includes(ordem?.coluna) && Math.abs(ordem.sentido) == 1;
    return Object.fromEntries(guardadas.filter(certa));
  } catch (e) {
    return {};
  }
}

const COLUNAS = [
  ['Nome', 'nome'],
  ['J', 'jogos'],
  ['V', 'vitórias'],
  ['E', 'empates'],
  ['D', 'derrotas'],
  ['Aprov.', 'aproveitamento'],
];

/** Título de coluna que ordena a lista. "nome" é o que o leitor de tela diz. */
export function botaoDeOrdem(lista, i, titulo, nome) {
  const { coluna, sentido } = ordemAtual(lista);
  const atual = coluna == i;
  const seta = atual ? `<i>${sentido < 0 ? '▾' : '▴'}</i>` : '';
  return [
    `<button class="so" data-so="${i}" data-sk="${lista}" title="Ordenar por ${nome}" `,
    `aria-label="Ordenar por ${nome}" ${atual ? 'aria-current="true"' : ''}>${titulo.length == 1 ? letraDaColuna(titulo, seta) : titulo + seta}</button>`,
  ].join('');
}

function cabecalhoComOrdem(filtro) {
  const comCampanhas = mostraCampanhas(filtro);
  const botoes = COLUNAS.map(([titulo, nome], i) =>
    botaoDeOrdem(filtro, i, i == 0 && filtro == 't' ? 'Ano' : titulo, nome),
  );
  const campanhas = comCampanhas ? CAMPANHAS_DO_ANO.map(([nome]) => `<span class="cp4">${nome}</span>`) : [];
  return `<div class="t gr h${comCampanhas ? ' g9' : ''}">${[...botoes, ...campanhas].join('')}</div>`;
}

// ---- escolha do estado ou país, na lista de adversários

export function escolhaDeLugar() {
  const outros = semFiltros(filtros, 'u');
  const porLugar = separar(
    jogos.filter(jogo => jogo.s && atende(jogo, outros)),
    jogo => jogo.u,
  );
  const lugares = [...porLugar.keys()].sort((a, b) => rotulo('u', a).localeCompare(rotulo('u', b), 'pt'));
  const opcao = lugar => {
    const nome = ESTADOS[lugar] ? `${esc(ESTADOS[lugar])}, ${lugar}` : esc(lugar);
    const times = new Set(porLugar.get(lugar).map(jogo => jogo.a)).size;
    return `<option value="${esc(lugar)}" ${filtros.u == lugar ? 'selected' : ''}>${nome} (${times})</option>`;
  };
  const grupo = (titulo, itens) =>
    itens.length ? `<optgroup label="${titulo}">${itens.map(opcao).join('')}</optgroup>` : '';
  return [
    '<select id="su" aria-label="Estado ou país"><option value="">Estado ou país</option>',
    grupo(
      'Estados',
      lugares.filter(lugar => ESTADOS[lugar]),
    ),
    grupo(
      'Países',
      lugares.filter(lugar => !ESTADOS[lugar]),
    ),
    '</select>',
  ].join('');
}
