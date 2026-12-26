// Página "Rodada a rodada" do Brasileirão. Os desenhos ficam em rodadas-linhas.js e rodadas-graficos.js.

import {
  mediaDeVaga,
  naRodada,
  somarAteRodada,
  temporadasNaSerieA,
  temPosicoes,
  temVagas,
  ULTIMA_RODADA,
} from '../calculos/campanha.js';
import { classificacao, vagas } from '../nucleo/dados.js';
import { endereco } from '../nucleo/endereco.js';
import { juntarComE } from '../nucleo/textos.js';
import {
  corDaTemporada,
  escolherPadrao,
  MAXIMO_DE_TEMPORADAS,
  medida,
  mostraFaixas,
  periodo,
  rodada,
  temporadasNoGrafico,
} from './rodadas-escolhas.js';
import { letraDaColuna, tabela } from '../pecas/linhas.js';
import { botaoDeExplicacao, explicacao } from '../pecas/explicacao.js';

export function paginaRodadas() {
  const temporadas = temporadasNaSerieA();
  const titulo = '<div><h1>Rodada a rodada</h1><p class="mut">Brasileirão Série A</p></div>';
  if (!temPosicoes('Brasileirão'))
    return `${titulo}<section class="card"><p>Sem as posições, não há o que mostrar.</p></section>`;
  escolherPadrao(temporadas);
  temporadas.reverse();
  return [
    titulo,
    escolhaDaRodada(),
    comparacaoDeTemporadas(temporadas),
    `<div class="g2 two">${posicoesMaisComuns()}`,
    `<section class="card"><h2>Pontos até a ${rodada}ª rodada${botaoDeExplicacao('pontos')}</h2>` +
      `${explicacao('pontos', 'Ano sem barra: Vasco fora da Série A.')}<div class="gf" id="g3"></div></section></div>`,
    tabelaDaRodada(temporadas),
  ].join('');
}

/** Botões lado a lado. "acao" é o atributo data- que navegacao/botoes.js procura. */
function botoes(acao, atual, opcoes) {
  const itens = opcoes.map(
    ([valor, texto]) =>
      `<button data-${acao}="${valor}" ${atual == valor ? 'aria-current="true"' : ''}>${texto}</button>`,
  );
  return `<div class="seg" role="group">${itens.join('')}</div>`;
}

function escolhaDaRodada() {
  const opcoes = Array.from({ length: ULTIMA_RODADA }, (_, i) => i + 1).map(
    n => `<option value="${n}" ${n == rodada ? 'selected' : ''}>${n}ª rodada</option>`,
  );
  const verJogos = endereco('', { c: 'Brasileirão', f: rodada + 'ª rodada' });
  return [
    `<div class="ctl rk"><button id="ant" aria-label="Rodada anterior" ${rodada == 1 ? 'disabled' : ''}>‹</button>`,
    `<select id="rsel" aria-label="Rodada">${opcoes.join('')}</select>`,
    `<button id="prox" aria-label="Próxima rodada" ${rodada == ULTIMA_RODADA ? 'disabled' : ''}>›</button>`,
    `<a class="go" href="${verJogos}">Ver os jogos</a></div>`,
  ].join('');
}

// ---- gráfico de linhas

function comparacaoDeTemporadas(temporadas) {
  const noGrafico = temporadasNoGrafico();
  const fora = temporadas.filter(temporada => !corDaTemporada[temporada]);
  const escolhidas = noGrafico.map(atual => {
    const opcoes = temporadas
      .filter(temporada => temporada == atual || fora.includes(temporada))
      .map(temporada => `<option ${temporada == atual ? 'selected' : ''}>${temporada}</option>`);
    const tirar =
      noGrafico.length > 1 ? `<button data-tp="${atual}" aria-label="Tirar ${atual} do gráfico">×</button>` : '';
    return [
      `<span class="tsi" style="--k:var(--s${corDaTemporada[atual]})">`,
      `<select data-tt="${atual}" aria-label="Trocar a temporada ${atual}">${opcoes.join('')}</select>${tirar}</span>`,
    ].join('');
  });
  const adicionar =
    noGrafico.length < MAXIMO_DE_TEMPORADAS
      ? '<select id="tmais" class="tsm" aria-label="Adicionar temporada"><option value="">+ Temporada</option>' +
        `${fora.map(temporada => `<option>${temporada}</option>`).join('')}</select>`
      : '';
  return [
    '<section class="card"><div class="ctl"><h2>Comparar temporadas</h2>',
    botoes('met', medida, [
      ['pos', 'Posição'],
      ['pts', 'Pontos'],
    ]),
    '</div><div class="tsl" role="group" aria-label="Temporadas no gráfico">',
    `${escolhidas.join('')}${adicionar}</div><div class="zmb"><span class="mut" id="zmt"></span>`,
    '<button data-zm="0" id="zm0">Ver tudo</button><button data-zm="-1" aria-label="Afastar o gráfico">−</button>',
    '<button data-zm="1" aria-label="Aproximar o gráfico">+</button></div><div class="gf" id="g1"></div>',
    medida == 'pos' && temVagas()
      ? `<div class="fxb"><button class="tg" id="fxm" aria-pressed="${mostraFaixas}">Zonas da tabela</button>${mostraFaixas ? botaoDeExplicacao('zonas') : ''}</div>`
      : '',
    medida == 'pos' && mostraFaixas && temVagas() ? explicacaoDasFaixas() : '',
    '</section>',
  ].join('');
}

function explicacaoDasFaixas() {
  const linhas = Object.entries(vagas)
    .reverse()
    .map(([ano, { libertadores, sulAmericana }]) => {
      const ate = sulAmericana ? `até o ${sulAmericana}º` : 'outro critério';
      return `<div class="t ct3"><b>${ano}</b><span>até o ${libertadores}º</span><span>${ate}</span></div>`;
    });
  const conteudo = [
    `<p>Até o ${mediaDeVaga('libertadores')}º lugar, Libertadores. `,
    `Até o ${mediaDeVaga('sulAmericana')}º, Sul-Americana. É a média da última posição com vaga pelo Brasileirão `,
    'nas temporadas do Vasco na Série A desde 2006.</p>',
    tabela(
      '<div class="t ct3 h"><span>Ano</span><span>Libertadores</span><span>Sul-Americana</span></div>',
      linhas.join(''),
    ),
    '<p>Vagas pelas copas ficam fora da conta. De 2012 a 2015, a vaga na Sul-Americana dependia também ',
    'da Copa do Brasil.</p>',
  ].join('');
  return explicacao('zonas', conteudo);
}

// ---- posições mais comuns e tabela

function posicoesMaisComuns() {
  const escolhidas = classificacao.filter(p => periodo == 't' || p.r == rodada);
  const faixas = [
    ['G-4', 1, 4],
    ['5º ao 16º', 5, 16],
    ['Z-4', 17, 20],
  ].map(([nome, de, ate]) => {
    const quantas = escolhidas.filter(p => p.pos >= de && p.pos <= ate).length;
    return `<div><b>${quantas}</b>${nome}</div>`;
  });
  return [
    '<section class="card"><div class="ctl"><h2>Posições mais comuns' + botaoDeExplicacao('posicoes') + '</h2>',
    botoes('hi', periodo, [
      ['r', rodada + 'ª rodada'],
      ['t', 'Todas'],
    ]),
    '</div>',
    explicacao(
      'posicoes',
      `${periodo == 'r' ? 'Quantas temporadas' : 'Quantas rodadas'} em cada posição. Faixa cinza: rebaixamento.`,
    ),
    `<div class="fx">${faixas.join('')}</div><div class="gf" id="g2"></div></section>`,
  ].join('');
}

const CABECALHO_DA_RODADA =
  '<div class="t re h"><span>Ano</span><span title="Posição">Pos.</span><span title="Pontos">Pts</span>' +
  `<span title="Vitórias">${letraDaColuna('V')}</span><span title="Empates">${letraDaColuna('E')}</span>` +
  `<span title="Derrotas">${letraDaColuna('D')}</span>` +
  '<span title="Gols pró">GP</span><span title="Gols contra">GC</span></div>';

function tabelaDaRodada(temporadas) {
  // a temporada em andamento só entra nas rodadas que já tem
  const anos = temporadas.map(temporada => naRodada(temporada, rodada)).filter(Boolean);
  const posicoes = anos.map(ano => ano.pos);
  /** 2012 e 2020 (1º) */
  const quemFicou = posicao => {
    const iguais = anos.filter(ano => ano.pos == posicao).map(ano => ano.t);
    return `${juntarComE(iguais.sort())} (${posicao}º)`;
  };
  const linhas = anos.map(({ t, pos, pts }) => {
    const { V, E, D, gp, gc } = somarAteRodada(t, rodada);
    return [
      `<div class="t re${corDaTemporada[t] ? ' on' : ''}">`,
      `<a class="k" href="${endereco('', { t, c: 'Brasileirão' })}">${t}</a><span><b>${pos}º</b></span>`,
      [pts, V, E, D, gp, gc].map(numero => `<span>${numero}</span>`).join(''),
      '</div>',
    ].join('');
  });
  const extremos = `melhor em ${quemFicou(Math.min(...posicoes))}, pior em ${quemFicou(Math.max(...posicoes))}`;
  return [
    `<section class="card"><h2>Na ${rodada}ª rodada: ${extremos}${botaoDeExplicacao('adiados')}</h2>`,
    explicacao('adiados', 'Inclui os jogos adiados.'),
    tabela(CABECALHO_DA_RODADA, linhas.join('')),
    '</section>',
  ].join('');
}
