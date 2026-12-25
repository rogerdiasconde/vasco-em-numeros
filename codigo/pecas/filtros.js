// Botões de filtro no alto das páginas.

import { campeonatoInteiro } from '../calculos/agenda.js';
import { ORDEM_DAS_FASES } from '../calculos/campanha.js';
import { cobrancas, teveDisputa } from '../calculos/penaltis.js';
import { separar } from '../calculos/retrospecto.js';
import { CAMPEONATOS, jogos, marcados, realizados } from '../nucleo/dados.js';
import { atende, filtros, jogadorDoEndereco, NOME_DO_FILTRO, pagina, rotulo, semFiltros, valorDe } from '../nucleo/endereco.js';
import { esc } from '../nucleo/textos.js';

const NOME_NO_BOTAO = {
  n: 'Técnico',
  t: 'Temporada',
  c: 'Campeonato',
  a: 'Adversário',
  m: 'Mando',
  s: 'Resultado',
  u: 'Estado ou país',
};

function jogosDaPagina() {
  if (pagina == 'futuros') return marcados;
  const jogador = jogadorDoEndereco(pagina);
  if (jogador) return realizados.filter(jogo => atende(jogo, { j: jogador }));
  if (pagina == 'penaltis') return realizados.filter(teveDisputa);
  if (pagina.startsWith('penaltis')) return realizados.filter(jogo => cobrancas([jogo]).length);
  const soRealizados = pagina == 'jogos' || pagina == 'recordes' || pagina.startsWith('jogadores') || filtros.s || filtros.g;
  return soRealizados ? realizados : jogos;
}

/** Rodadas em ordem, depois as da Taça Rio, depois o mata-mata até a final. */
function ordemDaRodada(rodada) {
  if (!/rodada/.test(rodada)) return 900 - ORDEM_DAS_FASES.indexOf(rodada);
  return parseInt(rodada) + (/Rio/.test(rodada) ? 100 : 0);
}

const alfabetica = (a, b) => a.localeCompare(b, 'pt');
const ORDEM = {
  t: (a, b) => b - a,
  c: (a, b) => CAMPEONATOS.indexOf(a) - CAMPEONATOS.indexOf(b),
  s: (a, b) => 'VED'.indexOf(a) - 'VED'.indexOf(b),
  f: (a, b) => ordemDaRodada(a) - ordemDaRodada(b) || alfabetica(a, b),
};

/** Pares [valor, número de jogos] que combinam com os outros filtros. Só a página de futuros conta os que faltam. */
function opcoesDoFiltro(filtro) {
  if (filtro == 'd' || filtro == 'l') return [];
  if (filtro == 'g') return [['Gols pró'], ['Gols contra']];
  const outros = semFiltros(filtros, filtro);
  const combinam = jogosDaPagina().filter(jogo => atende(jogo, outros) && valorDe(jogo, filtro));
  const ordem = ORDEM[filtro] || ((a, b) => alfabetica(rotulo(filtro, a), rotulo(filtro, b)));
  return [...separar(combinam, jogo => valorDe(jogo, filtro))]
    .map(([valor, lista]) => [valor, pagina == 'futuros' ? lista.length : lista.filter(jogo => jogo.s).length])
    .sort(([a], [b]) => ordem(a, b));
}

function botaoDeFiltro(filtro) {
  const atual = filtros[filtro];
  const opcoes = opcoesDoFiltro(filtro);
  const texto = atual ? rotulo(filtro, atual) : NOME_NO_BOTAO[filtro];
  const nome = NOME_DO_FILTRO[filtro];
  const podeTrocar = opcoes.length > 1 || (!atual && opcoes.length);
  if (!atual && !podeTrocar) return '';

  let escolha = '';
  if (podeTrocar) {
    const itens = opcoes.map(([valor, quantos]) => {
      const total = quantos ? ` (${quantos})` : '';
      const marcada = valor == atual ? 'selected' : '';
      return `<option value="${esc(valor)}" ${marcada}>${esc(rotulo(filtro, valor))}${total}</option>`;
    });
    const abertura = atual
      ? `<select data-ch="${filtro}" aria-label="Trocar ${nome}" title="Trocar ${nome}">`
      : `<select data-ch="${filtro}" aria-label="Filtrar por ${nome}"><option value="">${texto}</option>`;
    escolha = `${abertura}${itens.join('')}</select>`;
  }
  const tirar = atual
    ? `<button data-rm="${filtro}" aria-label="Remover filtro ${esc(texto)}" title="Tirar este filtro">×</button>`
    : '';
  const rotuloDoBotao = `<span class="cl">${esc(texto)}${podeTrocar ? '<i></i>' : ''}</span>`;
  return `<span class="ch ${atual ? 'on' : ''}"><span class="cs">${rotuloDoBotao}${escolha}</span>${tirar}</span>`;
}

/** Botões dos filtros da tela. "sugeridos" aparecem mesmo sem estar em uso. */
export function barraDeFiltros(sugeridos = []) {
  // na página de adversários, o estado é escolhido ao lado da busca
  const emUso = Object.keys(filtros).filter(filtro => filtro != 'u' || pagina != 'adversarios');
  const novos = sugeridos.filter(filtro => !filtros[filtro]);
  const botoes = [...emUso, ...novos].map(botaoDeFiltro).join('');
  if (!botoes) return '';
  const limpar = emUso.length > 1 ? '<button class="x" data-rm="*">Limpar tudo</button>' : '';
  return `<div class="chips">${botoes}${limpar}</div>`;
}

/** Mostra ou esconde as datas previstas. */
export const botaoCampeonatoInteiro = () =>
  `<button class="tg" id="int" aria-pressed="${campeonatoInteiro}">Campeonato inteiro</button>`;
