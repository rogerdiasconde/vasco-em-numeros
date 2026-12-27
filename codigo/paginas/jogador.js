// Página de um jogador: gols pelo Vasco e contra, por temporada, campeonato e adversário, os jogos, os pênaltis e os cartões.

import { ehContra, golsDoJogador, golsDosJogos, posicaoDe, quantosDoTipo, timesDosGols } from '../calculos/artilharia.js';
import { cartoesDosJogos, ehExpulsao } from '../calculos/cartoes.js';
import { venceuADisputa } from '../calculos/penaltis.js';
import { separar } from '../calculos/retrospecto.js';
import { ARQUIVOS_DOS_LANCES, falta, jogadores, nomeDoJogador, realizados } from '../nucleo/dados.js';
import { dataCompleta } from '../nucleo/datas.js';
import { atende, endereco, enderecoDoJogador, enderecoDoJogo, filtros, jogadorDoEndereco, rotulo, tela } from '../nucleo/endereco.js';
import { confronto } from '../nucleo/jogo.js';
import { esc, juntarComE, plural } from '../nucleo/textos.js';
import { barraDeAtalhos } from '../pecas/blocos.js';
import { comBotaoDeGols } from '../pecas/gols.js';
import { paginaNaoAchei } from './nao-achei.js';
import { TIPO_DO_CARTAO, quandoFoi } from '../pecas/cartoes.js';
import { avisoDeFalta } from '../pecas/falta.js';
import { barraDeFiltros } from '../pecas/filtros.js';
import { PERDIDO } from '../pecas/gols.js';
import { linhaDupla, pontoDoCampeonato, tabela, tabelaDeJogos } from '../pecas/linhas.js';

export function paginaDoJogador(texto) {
  const codigo = jogadorDoEndereco(texto);
  if (falta(...ARQUIVOS_DOS_LANCES, 'cartoes.json'))
    return `<div><h1>${esc(nomeDoJogador(codigo) || 'Jogador')}</h1></div>${avisoDeFalta('todos os gols, pênaltis e cartões')}`;
  if (!codigo) return paginaNaoAchei('Jogador não encontrado');
  const lista = realizados.filter(jogo => atende(jogo, { ...filtros, j: codigo }));
  const pelo = golsDoJogador(codigo, lista, 'V');
  const contra = golsDoJogador(codigo, lista, 'A');
  const naPropriaMeta = ['V', 'A'].flatMap(lado =>
    golsDosJogos(lista, lado).filter(lance => ehContra(lance) && lance.gol.p == codigo),
  );
  const penaltis = lancesDePenalti(codigo, lista);
  const disputas = disputasNoGol(codigo, lista);
  const cartoes = cartoesDosJogos(lista).filter(({ cartao }) => cartao.p == codigo);
  // a aba de onde a pessoa veio, se ele aparece nela. Se não, a primeira em que aparece
  const abas = [['jogadores', pelo], ['jogadores-contra', contra], ['jogadores-cartoes', cartoes]]
    .filter(([, lances]) => lances.length)
    .map(([aba]) => aba);
  const volta = abas.includes(tela.listaDeOrigem) ? tela.listaDeOrigem : abas[0] || 'jogadores';
  const conteudo = [
    numeros(pelo, contra, penaltis, disputas, cartoes),
    tabelasDosGols(codigo, pelo.length ? pelo : contra),
    blocoDeJogos('Jogos em que marcou pelo Vasco', pelo, tela.mostrados),
    blocoDeJogos('Jogos em que marcou contra o Vasco', contra),
    blocoDeJogos('Gol contra', naPropriaMeta),
    blocoDasDisputas(disputas),
    blocoDePenaltis(penaltis),
    blocoDasExpulsoes(cartoes.filter(ehExpulsao)),
    blocoDosAmarelos(cartoes.filter(lance => !ehExpulsao(lance))),
  ].join('');
  return [
    `<div><nav class="mg"><a href="${endereco(volta, filtros)}">‹ Jogadores</a></nav>`,
    `<h1>${esc(jogadores[codigo].nome)}</h1><p class="mut">${apresentacao(codigo, contra)}</p></div>`,
    barraDeFiltros(['t', 'c', 'a', 'm']),
    barraDeAtalhos(),
    conteudo || '<p>Nada neste recorte.</p>',
  ].join('');
}

function apresentacao(codigo, contra) {
  const times = timesDosGols(contra);
  return [
    esc(posicaoDe(codigo)),
    times.length && `Contra o Vasco, marcou por ${esc(juntarComE(times))}`,
    !filtros.t && 'Dados desde 2006',
  ]
    .filter(Boolean)
    .join('. ');
}

/** Quadrinhos do alto. Tocar desce até a lista daquela conta. */
function numeros(pelo, contra, penaltis, disputas, cartoes) {
  const expulsoes = cartoes.filter(ehExpulsao).length;
  const amarelos = cartoes.length - expulsoes;
  const defesas = penaltis.filter(({ defendeu }) => defendeu).length;
  const perdidos = penaltis.filter(({ defendeu, lance }) => !defendeu && lance.r != 'G');
  const [perdidosNaDisputa, perdidosEmJogo] = [true, false].map(
    naDisputa => perdidos.filter(({ emDisputa }) => !!emDisputa == naDisputa).length,
  );
  const doisLados = pelo.length && contra.length;
  const doTipo = (lances, lado) => [
    [quantosDoTipo(lances, 'P'), 'de pênalti' + lado, lances],
    [quantosDoTipo(lances, 'F'), 'de falta' + lado, lances],
  ];
  const quadros = [
    [pelo.length, plural(pelo.length, 'gol', 'gols').replace(/^\d+ /, '') + ' pelo Vasco', 'pelo'],
    ...doTipo(pelo, '').map(([n, texto]) => [n, texto, 'pelo']),
    [contra.length, plural(contra.length, 'gol', 'gols').replace(/^\d+ /, '') + ' contra o Vasco', 'contra'],
    ...(doisLados ? [] : doTipo(contra, '').map(([n, texto]) => [n, texto, 'contra'])),
    [defesas, defesas == 1 ? 'pênalti defendido' : 'pênaltis defendidos', 'penaltis'],
    [disputas.length, disputas.length == 1 ? 'disputa no gol' : 'disputas no gol', 'disputas'],
    [perdidosEmJogo, perdidosEmJogo == 1 ? 'pênalti perdido em jogo' : 'pênaltis perdidos em jogo', 'penaltis'],
    [perdidosNaDisputa, perdidosNaDisputa == 1 ? 'perdido em disputa' : 'perdidos em disputas', 'penaltis'],
    [amarelos, amarelos == 1 ? 'cartão amarelo' : 'cartões amarelos', 'amarelos'],
    [expulsoes, expulsoes == 1 ? 'expulsão' : 'expulsões', 'expulsoes'],
  ].filter(([numero]) => numero);
  if (!quadros.length) return '';
  const botoes = quadros.map(
    ([numero, texto, bloco]) => `<button class="hb" data-ir="j-${bloco}"><b>${numero}</b><span>${texto}</span></button>`,
  );
  return `<section class="card pn"><div class="hq hqc nj">${botoes.join('')}</div></section>`;
}

// ---- tabelas: tocar em uma linha soma o filtro

const MAXIMO_DE_LINHAS = 10;

function tabelasDosGols(codigo, lances) {
  const blocos = [
    ['Gols por temporada', 't'],
    ['Gols por campeonato', 'c'],
    ['Gols por adversário', 'a'],
  ].map(([titulo, filtro]) => {
    const grupos = [...separar(lances, ({ jogo }) => jogo[filtro])];
    // com uma linha só, repetiria o total
    if (grupos.length < 2) return '';
    grupos.sort(([a, x], [b, y]) => (filtro == 't' ? b - a : y.length - x.length || a.localeCompare(b, 'pt')));
    const visiveis = filtro == 'a' ? grupos.slice(0, MAXIMO_DE_LINHAS) : grupos;
    const linhas = visiveis.map(([valor, dele]) => {
      const ponto = filtro == 'c' ? pontoDoCampeonato(valor) : '';
      const link = enderecoDoJogador(codigo, { ...filtros, [filtro]: valor });
      return `<div class="t gj"><a class="k" href="${link}">${ponto}${esc(rotulo(filtro, valor))}</a><span>${dele.length}</span></div>`;
    });
    const nota =
      visiveis.length < grupos.length
        ? `<p class="mut nt">Os ${MAXIMO_DE_LINHAS} primeiros de ${grupos.length} adversários.</p>`
        : '';
    return `<section class="card"><h2>${titulo}</h2>${tabela('', linhas.join(''))}${nota}</section>`;
  });
  const conteudo = blocos.join('');
  return conteudo && `<div class="g2 tres">${conteudo}</div>`;
}

// ---- jogos

const BLOCO = { 'Jogos em que marcou pelo Vasco': 'j-pelo', 'Jogos em que marcou contra o Vasco': 'j-contra' };

function blocoDeJogos(titulo, lances, maximo = Infinity) {
  const jogos = [...new Set(lances.map(({ jogo }) => jogo))].reverse();
  if (!jogos.length) return '';
  const mostrarMais =
    jogos.length > maximo
      ? '<p class="pe"><button id="mais" class="go">Mostrar mais 20</button></p>'
      : '';
  const alto = comBotaoDeGols(`<h2>${titulo} (${jogos.length})</h2>`, jogos);
  return [
    `<section class="card w" id="${BLOCO[titulo] || 'j-meta'}">${alto}`,
    `${tabelaDeJogos(jogos.slice(0, maximo))}${mostrarMais}</section>`,
  ].join('');
}

// ---- disputas em que foi o goleiro

const disputasNoGol = (codigo, jogos) =>
  jogos
    .map(jogo => ({ jogo, contraEle: (jogo.disputa || []).filter(cobranca => cobranca.gk == codigo) }))
    .filter(({ contraEle }) => contraEle.length)
    .reverse();

function blocoDasDisputas(disputas) {
  if (!disputas.length) return '';
  const linhas = disputas.map(({ jogo, contraEle }) => {
    const quantas = resultado => contraEle.filter(cobranca => cobranca.r == resultado).length;
    const link = `<a class="k" href="#${enderecoDoJogo(jogo)}">${confronto(jogo)}</a>`;
    const placar = jogo.p.split('x');
    const venceu = venceuADisputa(jogo);
    const fim = `Vasco ${venceu ? 'venceu' : 'perdeu'} por ${esc((venceu ? placar : placar.reverse()).join(' × '))}`;
    return linhaDupla(`Defendeu ${quantas('D')}, sofreu ${quantas('G')}`, link, `${fim}, ${esc(jogo.c)}`, dataCompleta(jogo.d));
  });
  return [
    `<section class="card w" id="j-disputas"><h2>Disputas de pênaltis no gol (${disputas.length})</h2>`,
    `${tabela('', linhas.join(''))}</section>`,
  ].join('');
}

// ---- pênaltis: em disputa, perdidos em jogo e defendidos. O gol de pênalti em jogo já está nos gols

function lancesDePenalti(codigo, jogos) {
  const lances = jogos.flatMap(jogo => [
    ...(jogo.perdidos || []).map(lance => ({ jogo, lance })),
    ...(jogo.disputa || []).map(lance => ({ jogo, lance, emDisputa: true })),
  ]);
  return lances
    .filter(({ lance }) => lance.p == codigo || (lance.gk == codigo && lance.r == 'D'))
    .map(item => ({ ...item, defendeu: item.lance.p != codigo }))
    .reverse();
}

function blocoDePenaltis(lances) {
  if (!lances.length) return '';
  const linhas = lances.map(({ jogo, lance, emDisputa, defendeu }) => {
    const link = `<a class="k" href="#${enderecoDoJogo(jogo)}">${confronto(jogo)}</a>`;
    let titulo = lance.r == 'G' ? 'Fez' : `Perdeu, ${PERDIDO[lance.r]}`;
    if (defendeu) titulo = `Defendeu o de ${esc(jogadores[lance.p].nome)}`;
    const quando = emDisputa ? 'Na disputa' : `Aos ${lance.m}${lance.x ? '+' + lance.x : ''}'`;
    return linhaDupla(titulo, link, `${quando}, ${esc(jogo.c)}`, dataCompleta(jogo.d));
  });
  return [
    '<section class="card w" id="j-penaltis"><h2>Pênaltis <small>em disputas, perdidos e defendidos</small></h2>',
    `${tabela('', linhas.join(''))}</section>`,
  ].join('');
}

// ---- cartões

const maiuscula = texto => texto[0].toUpperCase() + texto.slice(1);

function blocoDasExpulsoes(lances) {
  if (!lances.length) return '';
  const linhas = [...lances].reverse().map(({ jogo, cartao }) => {
    const link = `<a class="k" href="#${enderecoDoJogo(jogo)}">${confronto(jogo)}</a>`;
    const tipo = TIPO_DO_CARTAO[cartao.k];
    const quando = quandoFoi(cartao);
    const detalhe = [cartao.m ? 'aos ' + quando : quando, esc(jogo.c)].filter(Boolean).join(', ');
    return linhaDupla(maiuscula(tipo), link, maiuscula(detalhe), dataCompleta(jogo.d));
  });
  return [
    `<section class="card w" id="j-expulsoes"><h2>Expulsões (${lances.length})</h2>`,
    `${tabela('', linhas.join(''))}</section>`,
  ].join('');
}

function blocoDosAmarelos(lances) {
  if (!lances.length) return '';
  const jogos = [...new Set(lances.map(({ jogo }) => jogo))].reverse();
  const mostrarMais =
    jogos.length > tela.mostradosContra
      ? '<p class="pe"><button data-mais="mostradosContra" class="go">Mostrar mais 20</button></p>'
      : '';
  const visiveis = jogos.slice(0, tela.mostradosContra);
  const alto = comBotaoDeGols(`<h2>Jogos com cartão amarelo (${jogos.length})</h2>`, visiveis);
  return [
    `<section class="card w" id="j-amarelos">${alto}`,
    `${tabelaDeJogos(visiveis)}${mostrarMais}</section>`,
  ].join('');
}
