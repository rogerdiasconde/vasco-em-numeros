// Gráficos das páginas com filtro: jogo a jogo, por temporada e posição final por ano.

import { posicaoFinal } from '../calculos/campanha.js';
import { agrupar, pontos, separar } from '../calculos/retrospecto.js';
import { marcados, realizados } from '../nucleo/dados.js';
import { endereco, filtros } from '../nucleo/endereco.js';
import { $, plural } from '../nucleo/textos.js';
import { atributosDaColuna, graficoDeColunas, ligarDica } from './graficos.js';
import { jogosPorAno, jogosPorMes } from './jogo-a-jogo.js';
import { botaoDeExplicacao, explicacao } from './explicacao.js';

const GRAFICOS = {
  r: {
    botao: 'Resultados',
    titulo: 'Jogos por temporada',
    eixo: 'Jogos',
    legenda: [
      ['bv', 'Vitórias'],
      ['be', 'Empates'],
      ['bd', 'Derrotas'],
    ],
    cores: ['sd', 'se', 'sv'],
    valores: soma => [soma.D, soma.E, soma.V],
  },
  g: {
    botao: 'Gols',
    titulo: 'Gols feitos e sofridos por temporada',
    eixo: 'Gols',
    legenda: [
      ['gn1', 'Gols feitos'],
      ['gn2', 'Gols sofridos'],
    ],
    cores: ['gn1', 'gn2'],
    valores: soma => [soma.gp, soma.gc],
    opcoes: { ladoALado: true },
  },
  a: {
    botao: 'Aproveit.',
    titulo: 'Aproveitamento por temporada',
    eixo: 'Aproveitamento',
    explicacao: 'Parte dos pontos em disputa que o Vasco ganhou',
    cores: ['s1'],
    valores: soma => [Math.round((pontos(soma) / (3 * soma.J)) * 100)],
    opcoes: { maximo: 100, sufixo: '%' },
  },
};
let escolhido = 'r';
export function escolherGrafico(qual) {
  escolhido = qual;
}

const CABEM_NA_COLUNA = 14;
let jogosDoGrafico = [];

/** Poucos jogos por ano: um quadradinho para cada. Muitos: colunas com o total do ano. */
export function graficosDoRecorte(jogos) {
  // a página da temporada já tem o Mês a mês
  if (jogos.length < 2 || (filtros.t && Object.keys(filtros).length == 1)) return '';
  const porAno = [...separar(jogos, jogo => jogo.t).values()];
  if (porAno.length == 1) return jogos.length > 4 ? jogosPorMes(jogos) : '';
  if (Math.max(...porAno.map(lista => lista.length)) <= CABEM_NA_COLUNA) return jogosPorAno(jogos);

  jogosDoGrafico = jogos;
  const { titulo, explicacao: texto, legenda } = GRAFICOS[escolhido];
  const botoes = Object.entries(GRAFICOS).map(
    ([qual, { botao }]) =>
      `<button data-gm="${qual}" ${qual == escolhido ? 'aria-current="true"' : ''}>${botao}</button>`,
  );
  const itens = legenda?.map(([classe, nome]) => `<span><i class="${classe}"></i>${nome}</span>`).join('');
  return [
    '<section class="card"><div class="ctl"><h2>Gráficos</h2>',
    `<div class="seg" role="group" aria-label="Gráfico">${botoes.join('')}</div></div>`,
    `<h3 class="sub">${titulo}${texto ? botaoDeExplicacao('grafico') : ''}</h3>`,
    texto ? explicacao('grafico', texto) : '',
    itens ? `<div class="vl lgd">${itens}</div>` : '',
    '<div class="gf" id="g4"></div></section>',
  ].join('');
}

export function desenharGraficosDoRecorte() {
  const porTemporada = $('#g4');
  if (porTemporada) desenharPorTemporada(porTemporada);
  const posicoes = $('#g5');
  if (posicoes) desenharPosicoes(posicoes);
}

function desenharPorTemporada(lugar) {
  const { eixo, cores, valores, opcoes } = GRAFICOS[escolhido];
  const itens = agrupar(jogosDoGrafico, 't')
    .reverse()
    .map(soma => ({
      rotulo: "'" + soma.valor.slice(2),
      link: endereco('jogos', { ...filtros, t: soma.valor }),
      descricao:
        `${soma.valor}: ${plural(soma.J, 'jogo', 'jogos')}, ${soma.V} V, ${soma.E} E, ${soma.D} D, ` +
        `gols ${soma.gp} a ${soma.gc}, ${soma.ap}`,
      valores: valores(soma),
    }));
  lugar.dataset.m = escolhido;
  graficoDeColunas(lugar, itens, cores, {
    titulo: eixo,
    descricao: 'Gráfico por temporada. Os números estão nas tabelas da página.',
    ...opcoes,
  });
}

/** Posição final no Brasileirão ou na Série B. O ano sem participação interrompe a linha. */
function desenharPosicoes(lugar) {
  const campeonato = filtros.c;
  const anos = [];
  for (let ano = 2006; ano <= +realizados.at(-1).t; ano++) anos.push(String(ano));
  const posicaoEm = ano => posicaoFinal(campeonato, ano);
  const emDisputa = ano => marcados.some(jogo => jogo.t == ano && jogo.c == campeonato);

  const largura = lugar.clientWidth;
  const altura = 260;
  const margem = 30;
  const base = 24;
  const topo = 24;
  const passo = (largura - margem) / anos.length;
  const x = i => margem + passo * (i + 0.5);
  const y = posicao => topo + ((posicao - 1) * (altura - topo - base - 8)) / 19;

  const trechos = anos.map((ano, i) => {
    const posicao = posicaoEm(ano);
    if (!posicao) return '';
    return `${posicaoEm(anos[i - 1]) ? 'L' : 'M'}${x(i).toFixed(1)} ${y(posicao).toFixed(1)}`;
  });
  const itens = anos.map(ano => {
    const posicao = posicaoEm(ano);
    return posicao
      ? { link: endereco('', { c: campeonato, t: ano }), descricao: `${ano}: ${posicao}º lugar` }
      : { link: '', descricao: `${ano}: ${emDisputa(ano) ? 'em disputa' : 'sem participação'}` };
  });

  // o número vai para baixo do ponto quando os vizinhos estão acima, para não ficar sobre a linha
  const distanciaDoNumero = (i, posicao) => {
    const vizinhos = [posicaoEm(anos[i - 1]), posicaoEm(anos[i + 1])].filter(Boolean);
    const media = vizinhos.reduce((a, b) => a + b, 0) / vizinhos.length;
    return media < posicao ? 20 : -10;
  };
  const ponto = (i, posicao) =>
    `<circle cx="${x(i)}" cy="${y(posicao)}" r="5" fill="var(--n1)" stroke="var(--bg)" stroke-width="2"/>` +
    `<text class="fo${passo > 24 ? '' : ' min'}" x="${x(i)}" y="${y(posicao) + distanciaDoNumero(i, posicao)}" ` +
    `text-anchor="middle">${posicao}º</text>`;

  const colunas = anos.map((ano, i) => {
    const posicao = posicaoEm(ano);
    const mostraAno = passo > 28 || (anos.length - 1 - i) % 2 == 0;
    return [
      `<g ${atributosDaColuna(i, itens[i])}>`,
      `<rect x="${margem + passo * i}" y="0" width="${passo}" height="${altura}" fill="transparent"/>`,
      posicao ? ponto(i, posicao) : '',
      mostraAno ? `<text x="${x(i)}" y="${altura - 5}" text-anchor="middle">'${ano.slice(2)}</text>` : '',
      '</g>',
    ].join('');
  });
  const eixo = [1, 5, 10, 15, 20].map(
    posicao =>
      `<line class="gl" x1="${margem}" x2="${largura}" y1="${y(posicao)}" y2="${y(posicao)}"/>` +
      `<text x="${margem - 6}" y="${y(posicao) + 4}" text-anchor="end">${posicao}º</text>`,
  );
  const rebaixamento =
    `<rect class="zr" x="${margem}" y="${y(16.5)}" width="${largura - margem}" ` +
    `height="${y(20) - y(16.5) + 8}" rx="4"/>`;
  lugar.innerHTML = [
    `<svg viewBox="0 0 ${largura} ${altura}" height="${altura}" role="group" `,
    `aria-label="Posição final em cada temporada">${rebaixamento}${eixo.join('')}`,
    `<path d="${trechos.join('')}" fill="none" stroke="var(--n1)" stroke-width="2" stroke-linejoin="round"/>`,
    `${colunas.join('')}</svg><div class="tp" hidden></div>`,
  ].join('');
  ligarDica(lugar, itens, { largura, passo, altura, margem });
}
