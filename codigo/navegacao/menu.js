// Menu do alto (computador) e barra de baixo com o botão "Mais" (celular).

import { endereco, filtros, listaDoFiltro, LISTAS, NOME_DA_LISTA, pagina } from '../nucleo/endereco.js';
import { $ } from '../nucleo/textos.js';
import { ehRodadas } from '../paginas/rodadas-escolhas.js';

const desenho = tracos => `<svg viewBox="0 0 24 24" aria-hidden="true">${tracos}</svg>`;

/** Os quatro primeiros ficam na barra do celular. Os outros, dentro do "Mais". */
const ICONES = [
  '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',
  '<path d="M4 6h16M4 12h16M4 18h16"/>',
  '<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"/>',
  '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
];
const ICONE_MAIS = '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.5"/>';
const ICONE_CORES =
  '<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>';

const itensDoMenu = () => [
  { nome: 'Início', link: '#inicio', atual: pagina == 'inicio' },
  { nome: 'Jogos', link: endereco('jogos', filtros), atual: pagina == 'jogos' || pagina == 'futuros' },
  { nome: 'Calendário', link: '#calendario', atual: pagina.startsWith('calendario') },
  ...Object.entries(LISTAS).map(([lista, filtro]) => ({
    nome: NOME_DA_LISTA[filtro],
    link: endereco(lista, filtros),
    atual: pagina == lista || lista == listaDoRecorte(),
  })),
  { nome: 'Jogadores', link: endereco('jogadores', filtros), atual: pagina.startsWith('jogador') },
  { nome: 'Pênaltis', link: endereco('penaltis', filtros), atual: pagina.startsWith('penaltis') },
  { nome: 'Rodadas', link: '#rodadas', atual: ehRodadas(pagina) },
  { nome: 'Recordes', link: '#recordes', atual: pagina == 'recordes' },
];

/** A página de um time, técnico etc. marca no menu a lista do primeiro filtro. */
function listaDoRecorte() {
  if (pagina) return null;
  return listaDoFiltro(Object.keys(filtros).find(filtro => NOME_DA_LISTA[filtro]));
}

const marca = atual => (atual ? 'aria-current="page"' : '');

export function desenharMenu() {
  const itens = itensDoMenu();
  $('#nav').innerHTML = itens.map(({ nome, link, atual }) => `<a href="${link}" ${marca(atual)}>${nome}</a>`).join('');

  const naBarra = ({ nome, link, atual }, i) =>
    `<a href="${link}" ${marca(atual)}>${i < ICONES.length ? desenho(ICONES[i]) : ''}<span>${nome}</span></a>`;
  const links = itens.map(naBarra);
  const noMais = itens.slice(ICONES.length);
  $('#tab').innerHTML = [
    ...links.slice(0, ICONES.length),
    `<button id="mn" aria-expanded="false" aria-controls="sub" ${marca(noMais.some(item => item.atual))}>`,
    `${desenho(ICONE_MAIS)}<span>Mais</span></button><div id="sub" hidden>`,
    ...links.slice(ICONES.length),
    `<button data-dal>${desenho(ICONE_CORES)}Cores para daltonismo</button></div>`,
  ].join('');
}

export function abrirMenuMais(abrir) {
  $('#sub').hidden = !abrir;
  $('#mn').setAttribute('aria-expanded', String(abrir));
}
export const menuMaisAberto = () => !!$('#sub') && !$('#sub').hidden;
