// Blocos de artilheiros dentro de outras páginas: a de um filtro (temporada, adversário etc.) e a de recordes.

import { artilheiros, posicaoDe } from '../calculos/artilharia.js';
import { separar } from '../calculos/retrospecto.js';
import { jogadores } from '../nucleo/dados.js';
import { dataCompleta } from '../nucleo/datas.js';
import { endereco, enderecoDoJogador, enderecoDoJogo, filtros, tela } from '../nucleo/endereco.js';
import { confronto } from '../nucleo/jogo.js';
import { esc, plural } from '../nucleo/textos.js';
import { linhaDupla, tabela } from './linhas.js';

const linkDoJogador = (codigo, base, classe = '') =>
  `<a ${classe} href="${enderecoDoJogador(codigo, base)}">${esc(jogadores[codigo].nome)}</a>`;

// ---- na página de um filtro

const PRIMEIROS = 6;

/** Uma lista só, do Vasco. Na página de um adversário, também a dele. Devolve os blocos prontos. */
export function blocosDeArtilheiros(lista) {
  // com um jogo só, os gols já estão na linha dele
  if (lista.length < 2) return [];
  const doVasco = blocoDeArtilheiros(lista, 'V', filtros.a && 'Vasco');
  return [doVasco, filtros.a && blocoDeArtilheiros(lista, 'A', filtros.a)].filter(Boolean);
}

function blocoDeArtilheiros(lista, lado, time) {
  const todos = artilheiros(lista, lado);
  if (!todos.length) return '';
  const linhas = todos
    .slice(0, PRIMEIROS)
    .map(
      ({ codigo, lances }) =>
        `<div class="t gj">${linkDoJogador(codigo, filtros, 'class="k"')}<span>${lances.length}</span></div>`,
    );
  const pagina = lado == 'V' ? 'jogadores' : 'jogadores-contra';
  const verTodos =
    todos.length > PRIMEIROS
      ? `<p style="padding-top:10px"><a href="${endereco(pagina, filtros)}" class="go">Ver os ${todos.length} artilheiros</a></p>`
      : '';
  return [
    `<section class="card agr"><h2>Artilheiros${time ? ` <small>${esc(time)}</small>` : ''}</h2>`,
    `${tabela('<div class="t gj h"><span></span><span>Gols</span></div>', linhas.join(''))}${verTodos}</section>`,
  ].join('');
}

// ---- nos recordes

export function recordesDeGols(lista) {
  const blocos = [
    filtros.t ? '' : maisGolsNaTemporada(lista),
    tresGolsNoJogo(lista, 'V', 'pelo Vasco', 'tresGols'),
    tresGolsNoJogo(lista, 'A', 'contra o Vasco', 'tresGolsContra'),
  ].join('');
  return blocos && `<div class="g2">${blocos}</div>`;
}

const MARCAS = 5;
const MARCAS_COM_EMPATE = 8;

/** As 5 maiores marcas. Quem empata com a quinta também entra, se couber em 8 linhas. */
function maisGolsNaTemporada(lista) {
  const marcas = [...separar(lista, jogo => jogo.t)]
    .flatMap(([ano, jogos]) => artilheiros(jogos, 'V').map(({ codigo, lances }) => ({ ano, codigo, gols: lances.length })))
    .sort((a, b) => b.gols - a.gols || b.ano - a.ano);
  if (!marcas.length) return '';
  const comEmpate = marcas.filter(({ gols }) => gols >= marcas[Math.min(MARCAS, marcas.length) - 1].gols);
  const visiveis = comEmpate.length > MARCAS_COM_EMPATE ? marcas.slice(0, MARCAS) : comEmpate;
  const linhas = visiveis.map(({ ano, codigo, gols }) => {
    const doAno = { ...filtros, t: ano };
    const linkDoAno = `<a href="${endereco('', doAno)}">${ano}</a>`;
    return linhaDupla(linkDoJogador(codigo, doAno, 'class="k"'), plural(gols, 'gol', 'gols'), posicaoDe(codigo), linkDoAno);
  });
  return `<section class="card"><h2>Mais gols em uma temporada</h2>${tabela('', linhas.join(''))}</section>`;
}

/** Do mais novo ao mais antigo. "limite" é quem guarda, em "tela", quantas linhas aparecem. */
function tresGolsNoJogo(lista, lado, deQuem, limite) {
  const feitos = lista
    .flatMap(jogo => artilheiros([jogo], lado).map(({ codigo, lances }) => ({ jogo, codigo, gols: lances.length })))
    .filter(({ gols }) => gols >= 3)
    .reverse();
  if (!feitos.length) return '';
  const linhas = feitos.slice(0, tela[limite]).map(({ jogo, codigo, gols }) =>
    linhaDupla(
      linkDoJogador(codigo, filtros) + (gols > 3 ? ` (${gols})` : ''),
      `<a class="k" href="#${enderecoDoJogo(jogo)}">${confronto(jogo)}</a>`,
      esc(jogo.c),
      dataCompleta(jogo.d),
    ),
  );
  const verTodos =
    feitos.length > tela[limite]
      ? `<p style="padding-top:10px"><button data-mais="${limite}" class="go">Ver todos os ${feitos.length}</button></p>`
      : '';
  return [
    `<section class="card"><h2>Três gols ou mais em um jogo <small>${deQuem}</small></h2>`,
    `${tabela('', linhas.join(''))}${verTodos}</section>`,
  ].join('');
}
