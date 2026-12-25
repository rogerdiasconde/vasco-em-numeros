// Menu do alto (computador) e barra de baixo com o botão "Mais" (celular). Os dois mostram os mesmos grupos.

import { endereco, filtros, listaDoFiltro, LISTAS, NOME_DA_LISTA, pagina } from '../nucleo/endereco.js';
import { $ } from '../nucleo/textos.js';
import { ehRodadas } from '../paginas/rodadas-escolhas.js';

const desenho = tracos => `<svg viewBox="0 0 24 24" aria-hidden="true">${tracos}</svg>`;

const ICONES = {
  Início: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',
  Jogos: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  Calendário: '<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"/>',
  Adversários: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
};
const ICONE_MAIS = '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.5"/>';
const ICONE_CORES =
  '<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>';

const inicio = () => ({ nome: 'Início', link: '#inicio', atual: pagina == 'inicio' });
const sobre = nome => ({ nome, link: '#sobre', atual: pagina == 'sobre' });

function itemDeLista(lista) {
  const nome = NOME_DA_LISTA[LISTAS[lista]];
  return { nome, link: endereco(lista, filtros), atual: pagina == lista || lista == listaDoRecorte() };
}

/** Os cinco grupos do menu, iguais no alto e no "Mais". Página nova entra em um deles. */
const gruposDoMenu = () => [
  {
    nome: 'Partidas',
    itens: [
      { nome: 'Jogos', link: endereco('jogos', filtros), atual: pagina == 'jogos' || pagina == 'futuros' },
      { nome: 'Calendário', link: '#calendario', atual: pagina.startsWith('calendario') },
    ],
  },
  {
    nome: 'Campeonatos',
    itens: [
      itemDeLista('competicoes'),
      itemDeLista('temporadas'),
      { nome: 'Rodadas', link: '#rodadas', atual: ehRodadas(pagina) },
    ],
  },
  {
    nome: 'Elenco',
    itens: [
      { nome: 'Jogadores', link: endereco('jogadores', filtros), atual: pagina.startsWith('jogador') },
      itemDeLista('tecnicos'),
    ],
  },
  { nome: 'Confrontos', itens: [itemDeLista('adversarios'), itemDeLista('estadios')] },
  {
    nome: 'Estatísticas',
    itens: [
      { nome: 'Recordes', link: '#recordes', atual: pagina == 'recordes' },
      { nome: 'Pênaltis', link: endereco('penaltis', filtros), atual: pagina.startsWith('penaltis') },
    ],
  },
];

/** A página de um time, técnico etc. marca no menu a lista do primeiro filtro. */
function listaDoRecorte() {
  if (pagina) return null;
  return listaDoFiltro(Object.keys(filtros).find(filtro => NOME_DA_LISTA[filtro]));
}

const marca = atual => (atual ? 'aria-current="page"' : '');
const temAtual = itens => itens.some(item => item.atual);
const linkSimples = ({ nome, link, atual }) => `<a href="${link}" ${marca(atual)}>${nome}</a>`;

/** Botão que abre a lista de id "lista". No computador, um para cada grupo; no celular, só o "Mais". */
const botaoDeMenu = (id, lista, atual, conteudo) =>
  `<button id="${id}" data-menu="${lista}" aria-expanded="false" aria-controls="${lista}" ${marca(atual)}>${conteudo}</button>`;

function menuDoAlto(grupos) {
  const doGrupo = ({ nome, itens }, i) =>
    `<div class="mgr">${botaoDeMenu('mg' + i, 'gl' + i, temAtual(itens), nome)}` +
    `<div id="gl${i}" class="mli" hidden>${itens.map(linkSimples).join('')}</div></div>`;
  return linkSimples(inicio()) + grupos.map(doGrupo).join('') + linkSimples(sobre('Sobre'));
}

function barraDoCelular(grupos) {
  const itens = [inicio(), ...grupos.flatMap(grupo => grupo.itens)];
  const naBarra = itens.filter(({ nome }) => ICONES[nome]);
  const noMais = [...itens.filter(({ nome }) => !ICONES[nome]), sobre('')];
  const doGrupo = ({ nome, itens }) =>
    `<div role="group" aria-label="${nome}"><b>${nome}</b>${itens.map(linkSimples).join('')}</div>`;
  return [
    ...naBarra.map(
      ({ nome, link, atual }) => `<a href="${link}" ${marca(atual)}>${desenho(ICONES[nome])}<span>${nome}</span></a>`,
    ),
    botaoDeMenu('mn', 'sub', temAtual(noMais), `${desenho(ICONE_MAIS)}<span>Mais</span>`),
    `<div id="sub" hidden>${grupos.map(doGrupo).join('')}${linkSimples(sobre('Sobre o projeto'))}`,
    `<button data-dal>${desenho(ICONE_CORES)}Cores para daltonismo</button></div>`,
  ].join('');
}

export function desenharMenu() {
  const grupos = gruposDoMenu();
  $('#nav').innerHTML = menuDoAlto(grupos);
  $('#tab').innerHTML = barraDoCelular(grupos);
}

const botaoAberto = () => $('[data-menu][aria-expanded="true"]');

/** Fecha o que estiver aberto. Responde qual era o botão. */
export function fecharMenu() {
  const botao = botaoAberto();
  if (!botao) return null;
  botao.setAttribute('aria-expanded', 'false');
  document.getElementById(botao.dataset.menu).hidden = true;
  return botao;
}

/** Abre a lista do botão tocado, ou fecha, se já era ela. Só uma fica aberta. */
export function alternarMenu(botao) {
  if (fecharMenu() == botao) return;
  botao.setAttribute('aria-expanded', 'true');
  document.getElementById(botao.dataset.menu).hidden = false;
}
