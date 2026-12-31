// Botão Voltar: guarda por onde a pessoa passou, com a rolagem e as listas abertas.

import { abrirEndereco, anunciarPagina, focar, manterFiltrosNoLugar, semPular } from './tela.js';
import { pagina, tela, TELA_NOVA } from '../nucleo/endereco.js';
import { $ } from '../nucleo/textos.js';

/** Telas visitadas: h endereço, t título, y rolagem e o que estava em "tela". Fica em sessionStorage. */
let visitadas = [{}];
let atual = 0;
const enderecoAtual = () => location.hash || '#inicio';

// Alguns navegadores não deixam mexer no histórico. Aí o Voltar abre o endereço, e "destino" diz qual tela era.
let semHistorico = false;
let destino = null;

try {
  history.scrollRestoration = 'manual';
  const guardadas = JSON.parse(sessionStorage.getItem('vt') || 'null');
  const i = history.state?.i;
  if (guardadas && i > 0 && guardadas[i]) {
    visitadas = guardadas;
    atual = i;
    tela.listaDeOrigem = visitadas[i].listaDeOrigem || '';
  }
} catch (e) {}

const guardarVisitadas = () => {
  try {
    sessionStorage.setItem('vt', JSON.stringify(visitadas));
  } catch (e) {}
};
addEventListener('pagehide', guardarVisitadas);

/** Escreve no histórico do navegador o número da tela atual. */
export function guardarNoHistorico(outros) {
  try {
    history.replaceState({ ...history.state, ...outros, i: atual }, '');
  } catch (e) {
    semHistorico = true;
  }
}

export const rolagemGuardada = () => visitadas[atual].y;

// ---- botão

/** Trocar de mês no calendário, de rodada ou de estado nos adversários não conta como outra tela. */
function nomeDaTela(hash) {
  if (/^#calendario/.test(hash || '')) return 'calendario';
  if (/^#rodadas(-\d+)?$/.test(hash || '')) return 'rodadas';
  return (hash || '#inicio').replace(/^(#adversarios.*?)--u-[a-z-]+?(?=--|$)/, '$1');
}

/** Posição da tela anterior, ou -1. */
function telaAnterior() {
  let i = atual - 1;
  while (i >= 0 && nomeDaTela(visitadas[i]?.h) == nomeDaTela(visitadas[atual].h)) i--;
  return i;
}

export function atualizarVoltar() {
  visitadas[atual].h = enderecoAtual();
  visitadas[atual].t = pagina == 'inicio' ? 'Início' : $('#m h1')?.textContent || '';
  const i = telaAnterior();
  const botao = $('#vol');
  botao.hidden = i < 0;
  if (i < 0) return;
  const texto = 'Voltar para ' + (visitadas[i].t || 'a tela anterior');
  botao.title = texto;
  botao.setAttribute('aria-label', texto);
}

$('#vol').addEventListener('click', () => {
  const i = telaAnterior();
  if (i < 0) return;
  if (semHistorico) {
    destino = i;
    location.hash = visitadas[i].h;
  } else history.go(i - atual);
});

addEventListener(
  'scroll',
  () => {
    // ao trocar de tela, a rolagem pode mudar antes de a nova aparecer
    if (visitadas[atual].h == enderecoAtual()) visitadas[atual].y = scrollY;
  },
  { passive: true },
);

// ---- troca de tela

/** Muda para uma tela já visitada, com o que estava aberto nela. */
function voltarPara(i) {
  atual = i;
  for (const nome in TELA_NOVA) tela[nome] = visitadas[i][nome] ?? TELA_NOVA[nome];
}

/** Aba de Jogadores de onde a pessoa veio, direto ou passando por outras fichas e jogos: "jogadores-cartoes". */
function listaDeOrigem({ h = '', listaDeOrigem = '' }) {
  if (/^#(jogador|jogo)-/.test(h)) return listaDeOrigem;
  return /^#(jogadores(-contra|-cartoes)?)(--|$)/.exec(h)?.[1] || '';
}

/** Nome buscado em Jogadores: continua ao trocar de aba ou de filtro. Sem o campo na tela, vale o último. */
function buscaQueContinua() {
  const ehJogadores = hash => /^#jogadores(-contra|-cartoes)?(--|$)/.test(hash || '');
  if (!ehJogadores(visitadas[atual].h) || !ehJogadores(enderecoAtual())) return '';
  return $('#bs') ? $('#bs').value : visitadas[atual].q || '';
}

function irParaTelaNova() {
  const q = buscaQueContinua();
  const origem = listaDeOrigem(visitadas[atual]);
  atual++;
  visitadas.length = atual;
  visitadas[atual] = { listaDeOrigem: origem, q };
  Object.assign(tela, TELA_NOVA, { listaDeOrigem: origem });
  guardarNoHistorico(q && { q });
}

addEventListener('hashchange', () => {
  Object.assign(visitadas[atual], tela);
  const i = destino ?? history.state?.i;
  destino = null;
  const jaVisitada = i != null && !!visitadas[i];
  if (jaVisitada) voltarPara(i);
  else irParaTelaNova();

  const rolagem = (jaVisitada && rolagemGuardada()) || 0;
  const rolagemAntes = scrollY;
  const trocouDeLugar = document.activeElement?.id == 'su';
  const ficouNoLugar = semPular(abrirEndereco);
  manterFiltrosNoLugar(false);
  guardarVisitadas();
  if (trocouDeLugar && $('#su')) {
    scrollTo({ top: rolagemAntes, behavior: 'instant' });
    focar('#su');
  } else if (!ficouNoLugar) scrollTo({ top: rolagem, behavior: 'instant' });
  anunciarPagina();
});
