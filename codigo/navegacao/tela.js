import { mostrarAtualizacao } from './atualizado.js';
import { atualizarVoltar } from './voltar.js';
import { endereco, filtros, lerEndereco, LISTAS, NOME_DA_LISTA, pagina } from '../nucleo/endereco.js';
import { $, esc } from '../nucleo/textos.js';
import { lembrarFiltros, paginaCalendario } from '../paginas/calendario.js';
import { desenharComparacao } from '../paginas/comparar-temporadas.js';
import { paginaInicio } from '../paginas/inicio.js';
import { paginaJogos } from '../paginas/jogos.js';
import { paginaDeLista } from '../paginas/listas.js';
import { paginaDaPartida } from '../paginas/partida.js';
import { paginaRecordes } from '../paginas/recordes.js';
import { paginaDoRecorte } from '../paginas/recorte.js';
import { desenharGraficosDasRodadas } from '../paginas/rodadas-graficos.js';
import { paginaRodadas } from '../paginas/rodadas.js';
import { montarAtalhos } from '../pecas/blocos.js';
import { marcarBotoesDeCores } from '../pecas/cores.js';
import { desenharGraficosDoRecorte } from '../pecas/graficos-do-recorte.js';
import { filtrarLista, ordenarLista } from '../pecas/listas.js';
import { ajustarMedidas } from '../pecas/medidas.js';

let mantemTopo = 0;
export function manterTopo() {
  mantemTopo = 1;
}
export function soltarTopo() {
  mantemTopo = 0;
}
export function abrirEndereco() {
  lerEndereco(abrirEndereco);
  desenhar();
}
const ICONES = {
  inicio: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',
  jogos: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  calendario: '<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"/>',
  adversarios: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
  mais: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.5"/>',
};
export function desenhar() {
  const k = LISTAS[pagina];
  $('#m').innerHTML =
    pagina == 'inicio'
      ? paginaInicio()
      : pagina == 'rodadas'
        ? paginaRodadas()
        : pagina == 'recordes'
          ? paginaRecordes()
          : pagina == 'jogos' || pagina == 'futuros'
            ? paginaJogos()
            : pagina.startsWith('calendario')
              ? paginaCalendario()
              : pagina.startsWith('jogo-')
                ? paginaDaPartida(pagina)
                : k
                  ? paginaDeLista(k)
                  : paginaDoRecorte();
  lembrarFiltros();
  $('#nav').innerHTML = [
    ['inicio', 'Início'],
    ['jogos', 'Jogos'],
    ['calendario', 'Calendário'],
    ...Object.entries(LISTAS).map(([p, k]) => [p, NOME_DA_LISTA[k]]),
    ['rodadas', 'Rodadas'],
    ['recordes', 'Recordes'],
  ]
    .map(
      ([p, n]) =>
        `<a href="${p == 'inicio' || p == 'rodadas' || p == 'recordes' || p == 'calendario' ? '#' + p : endereco(p, filtros)}" ${pagina == p || (p == 'calendario' && pagina.startsWith(p)) || (p == 'jogos' && pagina == 'futuros') || (!pagina && LISTAS[p] && LISTAS[p] == Object.keys(filtros).find(k => NOME_DA_LISTA[k])) ? 'aria-current="page"' : ''}>${n}</a>`,
    )
    .join('');
  const at = [...document.querySelectorAll('#nav a')].map(a => ({
      h: a.getAttribute('href'),
      n: a.textContent,
      c: a.hasAttribute('aria-current'),
    })),
    pr = ['inicio', 'jogos', 'calendario', 'adversarios'],
    A = (x, i) =>
      `<a href="${esc(x.h)}" ${x.c ? 'aria-current="page"' : ''}>${i ? `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONES[i]}</svg>` : ''}<span>${x.n}</span></a>`,
    re = at.slice(4);
  $('#tab').innerHTML =
    at
      .slice(0, 4)
      .map((x, i) => A(x, pr[i]))
      .join('') +
    `<button id="mn" aria-expanded="false" aria-controls="sub" ${re.some(x => x.c) ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${ICONES.mais}</svg><span>Mais</span></button><div id="sub" hidden>${re.map(x => A(x)).join('')}<button data-dal><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>Cores para daltonismo</button></div>`;
  marcarBotoesDeCores();
  desenharGraficosDasRodadas();
  desenharGraficosDoRecorte();
  desenharComparacao();
  mostrarAtualizacao();
  ordenarLista();
  montarAtalhos();
  ajustarMedidas();
  atualizarVoltar();
  if ($('#bs') && history.state?.q) {
    $('#bs').value = history.state.q;
    filtrarLista();
  }
}
const ancora = () => $('#cm') || (mantemTopo ? $('.chips') : null);
export const semPular = f => {
  const a = ancora()?.getBoundingClientRect().top,
    l = document.activeElement,
    s = l?.id
      ? '#' + l.id
      : l?.dataset?.ch
        ? `[data-ch="${l.dataset.ch}"]`
        : l?.dataset?.f
          ? `[data-f="${l.dataset.f}"]`
          : l?.getAttribute?.('aria-label')
            ? `[aria-label="${l.getAttribute('aria-label')}"]`
            : '';
  f();
  const c = ancora();
  if (a === undefined || !c) return false;
  scrollBy({ top: c.getBoundingClientRect().top - a, behavior: 'instant' });
  if (s) $('#m ' + s)?.focus({ preventScroll: true });
  return true;
};
