// O que cada botão faz. Um botão é achado pelo id ou pelo atributo data-... que ele tem.

import { alternarCampeonatoInteiro } from '../calculos/agenda.js';
import { abrirMenuMais, menuMaisAberto } from './menu.js';
import { desenhar, focar, focarTitulo, redesenhar, semPular } from './tela.js';
import { endereco, filtros, pagina, semFiltros, tela } from '../nucleo/endereco.js';
import { $ } from '../nucleo/textos.js';
import { alternarJanela, alternarPausas } from '../paginas/calendario-pausas.js';
import { alternarFiltros } from '../paginas/calendario.js';
import { alternarOutrasCompeticoes } from '../paginas/competicoes.js';
import { escolherDia } from '../paginas/inicio.js';
import { escolherVisao } from '../paginas/resumo-do-ano-janelas.js';
import {
  alternarFaixas,
  escolherMedida,
  escolherPeriodo,
  escolherRodada,
  guardarRodadaNoEndereco,
  rodada,
  tirarTemporada,
} from '../paginas/rodadas-escolhas.js';
import { aproximar, verTudo } from '../paginas/rodadas-linhas.js';
import { apagarBuscas } from '../nucleo/preferencias.js';
import { abrirBusca, mostrarResultados } from '../pecas/busca.js';
import { alternarExplicacao } from '../pecas/explicacao.js';
import { alternarGols } from '../pecas/gols.js';
import { escolherGrafico } from '../pecas/graficos-do-recorte.js';
import { filtrarLista, limitarLista } from '../pecas/lista-na-tela.js';
import { ordenarPor } from '../pecas/listas.js';

const POR_ID = {
  // alto da página. "Pular" é botão, e não link, porque o endereço depois do # é o da tela
  pular() {
    scrollTo({ top: 0, behavior: 'instant' });
    focarTitulo();
  },
  lupa: abrirBusca,
  buscar: abrirBusca,
  bgx: () => $('#bg').close(),
  mn: () => abrirMenuMais(!menuMaisAberto()),
  // quando os jogos não carregam
  rec: () => location.reload(),
  // listas
  mais() {
    tela.mostrados += 20;
    desenhar();
  },
  oc() {
    alternarOutrasCompeticoes();
    redesenhar('#oc');
  },
  // calendário
  cfi() {
    alternarFiltros();
    redesenhar('#cfi');
  },
  jan() {
    alternarJanela();
    semPular(desenhar);
  },
  pau() {
    alternarPausas();
    semPular(desenhar);
  },
  int() {
    alternarCampeonatoInteiro();
    semPular(desenhar);
  },
  // rodada a rodada
  ant: () => mudarRodada(-1, '#ant'),
  prox: () => mudarRodada(1, '#prox'),
  fxm() {
    alternarFaixas();
    redesenhar('#fxm');
  },
};

/** Cada função recebe o valor do atributo e o botão. */
const POR_ATRIBUTO = {
  // navegação
  go: link => (location.hash = link),
  ir: descerAte,
  rm: tirarFiltro,
  // início: outro dia em "Neste dia"
  dz(dia, botao) {
    const nome = botao.getAttribute('aria-label');
    escolherDia(dia);
    redesenhar(nome && `#m [aria-label="${nome}"]`);
  },
  // apagar as últimas buscas
  ab() {
    apagarBuscas();
    mostrarResultados();
    $('#bgi').focus();
  },
  // exemplo de busca
  ex(texto) {
    $('#bgi').value = texto;
    mostrarResultados();
    $('#bgi').focus();
  },
  // listas
  inf: alternarExplicacao,
  mg: (_, botao) => alternarGols(botao),
  td() {
    tela.listaInteira = true;
    limitarLista();
  },
  so: ordenarColuna,
  mais(limite) {
    tela[limite] += 20;
    redesenhar();
  },
  // gráficos
  gm(qual) {
    escolherGrafico(qual);
    redesenhar();
  },
  vj(visao) {
    escolherVisao(visao);
    redesenhar(`[data-vj="${visao}"]`);
  },
  met(qual) {
    escolherMedida(qual);
    redesenhar();
  },
  hi(qual) {
    escolherPeriodo(qual);
    redesenhar();
  },
  tp(temporada) {
    tirarTemporada(temporada);
    redesenhar();
  },
  zm(sentido) {
    if (sentido == '0') verTudo();
    else aproximar(sentido > 0 ? 0.6 : 1 / 0.6);
  },
};

// sem isto, o iPhone não escurece a linha ou o botão tocado
document.addEventListener('touchstart', () => {}, { passive: true });

document.addEventListener('click', e => {
  if (abrirLinhaTocada(e.target)) return;
  if (menuMaisAberto() && !e.target.closest('#mn')) abrirMenuMais(false);
  const botao = e.target.closest('button');
  if (!botao) return;
  if (Object.hasOwn(POR_ID, botao.id)) {
    POR_ID[botao.id]();
    return;
  }
  for (const atributo in POR_ATRIBUTO)
    if (atributo in botao.dataset) {
      POR_ATRIBUTO[atributo](botao.dataset[atributo], botao);
      return;
    }
});

/** Tocar em qualquer ponto da linha de uma tabela abre o link principal dela. */
function abrirLinhaTocada(alvo) {
  const selecionandoTexto = String(getSelection());
  if (alvo.closest('a,button,select,input,label') || selecionandoTexto) return false;
  const linha = alvo.closest('#m .t:not(.h)');
  const link =
    linha && (linha.querySelector('a.k') || linha.querySelector('.k a') || linha.querySelector('a[href^="#jogo-"]'));
  link?.click();
  return !!link;
}

function descerAte(id) {
  // altura do que fica parado no alto da tela
  const alto = innerWidth > 700 ? $('header').offsetHeight + 70 : 112;
  scrollTo({
    top: document.getElementById(id).getBoundingClientRect().top + scrollY - alto,
    behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth',
  });
}

/** "*" tira todos. Sem nenhum filtro, a página de um time vira a lista de jogos. */
function tirarFiltro(filtro) {
  const restantes = filtro == '*' ? {} : semFiltros(filtros, filtro);
  const semNada = !Object.keys(restantes).length;
  location.hash = endereco(pagina || (semNada ? 'jogos' : ''), restantes);
}

function ordenarColuna(coluna, botao) {
  ordenarPor(botao.dataset.sk, +coluna);
  const buscado = $('#bs')?.value;
  redesenhar();
  if (buscado) {
    $('#bs').value = buscado;
    filtrarLista();
  }
  focar(`[data-sk="${botao.dataset.sk}"][data-so="${coluna}"]`);
}

function mudarRodada(distancia, botao) {
  escolherRodada(rodada + distancia);
  guardarRodadaNoEndereco();
  desenhar();
  $(botao)?.focus();
}
