import { agrupar } from '../calculos/retrospecto.js';
import { realizados } from '../nucleo/dados.js';
import { atende, filtros, NOME_DA_LISTA, NOME_DO_FILTRO } from '../nucleo/endereco.js';
import { compararTemporadas } from './comparar-temporadas.js';
import { paginaCompeticoes } from './competicoes.js';
import { barraDeFiltros } from '../pecas/filtros.js';
import { escolhaDeLugar, tabelaDaLista } from '../pecas/listas.js';

export function paginaDeLista(k) {
  if (k == 'c' && !Object.keys(filtros).length) return paginaCompeticoes();
  const x = agrupar(
    realizados.filter(j => atende(j, filtros)),
    k,
  );
  return (
    `<div><h1>${NOME_DA_LISTA[k]}</h1>${k == 't' && x.length > 1 ? '<button class="go" data-ir="s-ct">Comparar temporadas</button>' : ''}</div>${barraDeFiltros()}<section class="card">${(x.length > 12 && k != 't') || k == 'a' ? `<div class="bs">${k == 'a' ? escolhaDeLugar() : ''}<input id="bs" type="search" autocomplete="off" enterkeyhint="search" placeholder="Buscar ${NOME_DO_FILTRO[k]}" aria-label="Buscar ${NOME_DO_FILTRO[k]}"${k == 'a' ? ' role="combobox" aria-expanded="false" aria-controls="bl" aria-autocomplete="list"' : ''}>${k == 'a' ? '<div id="bl" role="listbox" aria-label="Adversários" hidden></div>' : ''}<span class="mut" id="bn" role="status">${x.length} no total</span></div><p id="ba" role="status"></p>` : ''}${x.length ? tabelaDaLista(k, x, 'full').replace(/<\/div>$/, k == 'a' ? '<div class="t gr h tot"></div></div>' : '</div>') : '<p>Nenhuma partida neste recorte.</p>'}${x.length > 60 ? `<p id="td" style="padding-top:10px"><button class="go" data-td="1">Mostrar todos os ${x.length}</button></p>` : ''}</section>` +
    (k == 't' ? compararTemporadas() : '')
  );
}
