// Desenha a tela pedida no endereço. Toda mudança passa por "desenhar", que refaz a página inteira.

import { mostrarAtualizacao } from './atualizado.js';
import { desenharMenu } from './menu.js';
import { atualizarVoltar } from './voltar.js';
import { filtros, lerEndereco, LISTAS, pagina } from '../nucleo/endereco.js';
import { $ } from '../nucleo/textos.js';
import { lembrarFiltros, paginaCalendario } from '../paginas/calendario.js';
import { mesNaoExiste } from '../paginas/calendario-endereco.js';
import { desenharComparacao } from '../paginas/comparar-temporadas.js';
import { paginaInicio } from '../paginas/inicio.js';
import { paginaJogos } from '../paginas/jogos.js';
import { paginaDoJogador } from '../paginas/jogador.js';
import { paginaJogadores } from '../paginas/jogadores.js';
import { paginaDeLista } from '../paginas/lista.js';
import { paginaPenaltis } from '../paginas/penaltis.js';
import { paginaNaoAchei } from '../paginas/nao-achei.js';
import { paginaDaPartida } from '../paginas/partida.js';
import { paginaRecordes } from '../paginas/recordes.js';
import { paginaDoRecorte } from '../paginas/recorte.js';
import { ehRodadas, lerRodadaDoEndereco } from '../paginas/rodadas-escolhas.js';
import { desenharGraficosDasRodadas } from '../paginas/rodadas-graficos.js';
import { paginaRodadas } from '../paginas/rodadas.js';
import { paginaSobre } from '../paginas/sobre.js';
import { montarAtalhos } from '../pecas/blocos.js';
import { desenharGraficosDoRecorte } from '../pecas/graficos-do-recorte.js';
import { descreverTabelas } from '../pecas/leitor-de-tela.js';
import { filtrarLista, ordenarLista } from '../pecas/lista-na-tela.js';
import { ajustarMedidas } from '../pecas/medidas.js';

const PAGINAS = {
  inicio: paginaInicio,
  jogos: paginaJogos,
  futuros: paginaJogos,
  recordes: paginaRecordes,
  jogadores: paginaJogadores,
  'jogadores-contra': paginaJogadores,
  'jogadores-cartoes': paginaJogadores,
  penaltis: paginaPenaltis,
  'penaltis-goleiros': paginaPenaltis,
  'penaltis-cobradores': paginaPenaltis,
  sobre: paginaSobre,
};

const NAO_EXISTE = 'Página não encontrada';

function conteudoDaPagina() {
  if (Object.hasOwn(PAGINAS, pagina)) return PAGINAS[pagina]();
  if (pagina.startsWith('calendario')) return mesNaoExiste() ? paginaNaoAchei(NAO_EXISTE) : paginaCalendario();
  if (ehRodadas(pagina)) return paginaRodadas();
  if (pagina.startsWith('jogador-')) return paginaDoJogador(pagina);
  if (pagina.startsWith('jogo-')) return paginaDaPartida(pagina);
  if (Object.hasOwn(LISTAS, pagina)) return paginaDeLista(LISTAS[pagina]);
  if (pagina && !Object.keys(filtros).length) return paginaNaoAchei(NAO_EXISTE);
  return paginaDoRecorte();
}

const NOME_DO_SITE = document.title;

/** Nome da aba, do histórico e dos favoritos: o título da página. No Início, só o nome do site. */
function nomearAba() {
  const titulo = pagina != 'inicio' && $('#m h1')?.innerText.replace(/\s+/g, ' ').trim();
  document.title = titulo ? `${titulo} | ${NOME_DO_SITE}` : NOME_DO_SITE;
}

export function abrirEndereco() {
  lerEndereco(abrirEndereco);
  if (ehRodadas(pagina)) lerRodadaDoEndereco(pagina);
  desenhar();
}

let desenhado = '';

export function desenhar() {
  desenhado = conteudoDaPagina();
  $('#m').innerHTML = desenhado;
  lembrarFiltros();
  desenharMenu();
  // daqui para baixo, o que depende da página já estar na tela
  desenharGraficosDasRodadas();
  desenharGraficosDoRecorte();
  desenharComparacao();
  mostrarAtualizacao();
  ordenarLista();
  descreverTabelas();
  montarAtalhos();
  ajustarMedidas();
  atualizarVoltar();
  nomearAba();
  const buscaGuardada = history.state?.q;
  if ($('#bs') && buscaGuardada) {
    $('#bs').value = buscaGuardada;
    filtrarLista();
  }
}

/** Leva o foco ao título, sem contorno: o leitor de tela diz a página nova, e o Tab continua dali. */
export function focarTitulo() {
  const titulo = $('#m h1');
  if (!titulo) return;
  titulo.tabIndex = -1;
  titulo.focus({ preventScroll: true });
}

/** Depois de trocar de página, o que estava selecionado sumiu ou ficou no menu. */
export function anunciarPagina() {
  if (!$('#m').contains(document.activeElement) && !$('#bg').open) focarTitulo();
}

// ---- desenhar sem a página pular

/** Refaz a tela na mesma rolagem. "foco" é o que continua selecionado para quem usa o teclado. */
export function redesenhar(foco) {
  const altura = scrollY;
  desenhar();
  scrollTo({ top: altura, behavior: 'instant' });
  focar(foco);
}

/**
 * Os lances chegaram depois de a tela abrir. Refaz só se algo mudou, sem tirar do lugar o título que a pessoa está vendo
 * nem o que está selecionado.
 */
export function completarTela() {
  lerEndereco(abrirEndereco);
  if (conteudoDaPagina() == desenhado) return;
  const titulos = () => [...document.querySelectorAll('#m h2')];
  const visto = scrollY > 0 && titulos().find(titulo => titulo.getBoundingClientRect().bottom > 0);
  const antes = visto && { texto: visto.textContent, top: visto.getBoundingClientRect().top };
  const selecionado = $('#m').contains(document.activeElement) && seletorDe(document.activeElement);
  redesenhar(selecionado && '#m ' + selecionado);
  const mesmo = antes && titulos().find(titulo => titulo.textContent == antes.texto);
  if (mesmo) scrollBy({ top: mesmo.getBoundingClientRect().top - antes.top, behavior: 'instant' });
}

export const focar = seletor => seletor && $(seletor)?.focus({ preventScroll: true });

// Trocar um filtro muda o endereço, mas a pessoa continua no mesmo lugar: o alto da página não volta a aparecer.
let mantemFiltrosNoLugar = false;
export function manterFiltrosNoLugar(manter) {
  mantemFiltrosNoLugar = manter;
}

/** O que não pode sair do lugar: a troca de mês, no calendário, ou os filtros. */
const pontoFixo = () => $('#cm') || (mantemFiltrosNoLugar ? $('.chips') : null);

/** Como achar de novo, na tela refeita, o botão ou campo selecionado. */
function seletorDe(elemento) {
  if (elemento?.id) return '#' + elemento.id;
  if (elemento?.dataset?.ch) return `[data-ch="${elemento.dataset.ch}"]`;
  const nome = elemento?.getAttribute?.('aria-label');
  return nome ? `[aria-label="${nome}"]` : '';
}

/** Chama "mudar" e devolve o ponto fixo à mesma altura. Responde se havia ponto fixo antes e depois. */
export function semPular(mudar) {
  const antes = pontoFixo()?.getBoundingClientRect().top;
  const selecionado = seletorDe(document.activeElement);
  mudar();
  const depois = pontoFixo();
  if (antes === undefined || !depois) return false;
  scrollBy({ top: depois.getBoundingClientRect().top - antes, behavior: 'instant' });
  if (selecionado) focar('#m ' + selecionado);
  return true;
}
