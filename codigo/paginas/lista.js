// Páginas de lista: adversários, técnicos, estádios, temporadas e competições (com filtro).

import { agrupar } from '../calculos/retrospecto.js';
import { realizados } from '../nucleo/dados.js';
import { atende, filtros, NOME_DA_LISTA, NOME_DO_FILTRO } from '../nucleo/endereco.js';
import { compararTemporadas } from './comparar-temporadas.js';
import { paginaCompeticoes } from './competicoes.js';
import { barraDeFiltros } from '../pecas/filtros.js';
import { escolhaDeLugar, listaCompleta } from '../pecas/listas.js';

export function paginaDeLista(filtro) {
  if (filtro == 'c' && !Object.keys(filtros).length) return paginaCompeticoes();
  const somas = agrupar(
    realizados.filter(jogo => atende(jogo, filtros)),
    filtro,
  );
  const temBusca = filtro == 'a' || (filtro != 't' && somas.length > 12);
  const irParaComparar =
    filtro == 't' && somas.length > 1 ? '<button class="go" data-ir="s-ct">Comparar temporadas</button>' : '';
  const mostrarTodos =
    somas.length > 60
      ? `<p id="td" style="padding-top:10px"><button class="go" data-td="1">Mostrar todos os ${somas.length}</button></p>`
      : '';
  return [
    `<div><h1>${NOME_DA_LISTA[filtro]}</h1>${irParaComparar}</div>${barraDeFiltros()}<section class="card">`,
    temBusca ? campoDeBusca(filtro, somas.length) : '',
    somas.length ? listaCompleta(filtro, somas) : '<p>Nenhuma partida neste recorte.</p>',
    `${mostrarTodos}</section>${filtro == 't' ? compararTemporadas() : ''}`,
  ].join('');
}

function campoDeBusca(filtro, total) {
  const texto = 'Buscar ' + NOME_DO_FILTRO[filtro];
  const adversarios = filtro == 'a';
  const comSugestoes = adversarios
    ? ' role="combobox" aria-expanded="false" aria-controls="bl" aria-autocomplete="list"'
    : '';
  return [
    `<div class="bs">${adversarios ? escolhaDeLugar() : ''}`,
    '<input id="bs" type="search" autocomplete="off" enterkeyhint="search" ',
    `placeholder="${texto}" aria-label="${texto}"${comSugestoes}>`,
    adversarios ? '<div id="bl" role="listbox" aria-label="Adversários" hidden></div>' : '',
    `<span class="mut" id="bn" role="status">${total} no total</span></div><p id="ba" role="status"></p>`,
  ].join('');
}
