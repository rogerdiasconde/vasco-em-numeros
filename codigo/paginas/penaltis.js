// Página de pênaltis: disputas (#penaltis), goleiros (#penaltis-goleiros) e cobradores (#penaltis-cobradores).

import { cobradores, cobrancas, goleiros, ordenar, placarDas, teveDisputa, venceuADisputa } from '../calculos/penaltis.js';
import { ARQUIVOS_DOS_LANCES, falta, jogadores, realizados } from '../nucleo/dados.js';
import { atende, endereco, enderecoDoJogador, enderecoDoJogo, filtros, pagina, tela } from '../nucleo/endereco.js';
import { dataCompleta } from '../nucleo/datas.js';
import { faseCompleta } from '../nucleo/jogo.js';
import { esc, juntarComE, plural } from '../nucleo/textos.js';
import { avisoDeFalta } from '../pecas/falta.js';
import { barraDeFiltros } from '../pecas/filtros.js';
import { compridoOuCurto, pontoDoCampeonato, tabela } from '../pecas/linhas.js';
import { botaoDeOrdem, ordemAtual } from '../pecas/listas.js';

const ABAS = {
  penaltis: ['Disputas', blocoDasDisputas],
  'penaltis-goleiros': ['Goleiros', blocosDosGoleiros],
  'penaltis-cobradores': ['Cobradores', blocosDosCobradores],
};

export function paginaPenaltis() {
  const lista = realizados.filter(jogo => atende(jogo, filtros));
  const abas = Object.entries(ABAS).map(
    ([nome, [texto]]) =>
      `<a href="${endereco(nome, filtros)}" ${nome == pagina ? 'aria-current="true"' : ''}>${texto}</a>`,
  );
  // as disputas saem mesmo assim, com os placares, que estão nos jogos
  const semDados = pagina != 'penaltis' && falta(...ARQUIVOS_DOS_LANCES);
  return [
    `<div><h1>Pênaltis</h1>${filtros.t ? '' : '<p class="mut">Em jogos e em disputas, desde 2006</p>'}</div>`,
    `<div class="seg" role="group" aria-label="O que mostrar">${abas.join('')}</div>`,
    semDados
      ? avisoDeFalta('todos os pênaltis')
      : barraDeFiltros(['t', 'c', 'a', 'm']) + (ABAS[pagina][1](lista) || '<p>Nenhum pênalti neste recorte.</p>'),
  ].join('');
}

// ---- disputas

const deQuantos = ({ feitos, batidos }) => `${feitos} de ${batidos}`;

function blocoDasDisputas(lista) {
  const jogos = lista.filter(teveDisputa).reverse();
  if (!jogos.length) return '<p>Nenhuma disputa neste recorte.</p>';
  const vencidas = jogos.filter(venceuADisputa).length;
  const semCobrancas = falta('disputas.json');
  const [vasco, adversarios] = ['V', 'A'].map(
    lado => placarDas(cobrancas(jogos).filter(({ lance }) => lance.l == lado)).emDisputa,
  );
  const linhas = jogos.map(jogo => {
    const data = dataCompleta(jogo.d);
    const [resultado, dica] = venceuADisputa(jogo) ? ['V', 'Vasco venceu'] : ['D', 'Vasco perdeu'];
    return [
      `<div class="t dsp"><span>${compridoOuCurto(data, data.replace(/\/20(\d\d)$/, '/$1'))}</span>`,
      `<span><a class="k" href="#${enderecoDoJogo(jogo)}">${esc(jogo.a)}</a>`,
      `<small>${pontoDoCampeonato(jogo.c)}${esc(jogo.c)}, ${esc(faseCompleta(jogo))}</small></span>`,
      `<b>${jogo.p.replace('x', ' × ')}</b><span class="q ${resultado}" title="${dica}">${resultado}</span></div>`,
    ].join('');
  });
  return [
    `<section class="card w"><h2>${plural(jogos.length, 'disputa', 'disputas')}, ${plural(vencidas, 'vencida', 'vencidas')}</h2>`,
    semCobrancas ? '' : `<p class="mut">Gols nas cobranças: Vasco ${deQuantos(vasco)}, adversários ${deQuantos(adversarios)}</p>`,
    `${tabela('', linhas.join(''))}</section>${semCobrancas ? avisoDeFalta('as cobranças') : ''}`,
  ].join('');
}

// ---- goleiros e cobradores: tabelas com ordem à escolha

/** Colunas: [título, título curto, nome por extenso, valor, texto na tela]. A do nome vem antes e não está aqui. */
const DOS_GOLEIROS = [
  ['Disputas', 'Disp.', 'disputas', g => g.disputas],
  ['Vencidas', 'Venc.', 'disputas vencidas', g => g.vencidas],
  ['Cobranças', '', 'cobranças em disputas', g => g.cobrancas],
  ['Sofridos', 'Sofr.', 'gols sofridos em disputas', g => g.sofridos],
  ['Fora', '', 'cobranças para fora ou na trave, em disputas', g => g.paraFora],
  ['Defesas', 'Def.', 'defesas em disputas', g => g.defesasNaDisputa],
  ['Defesas', 'Def.', 'defesas em jogo', g => g.defesasEmJogo],
  ['Total', 'Total', 'total de defesas', g => g.defesas],
];
const DOS_ADVERSARIOS = [
  ['Em disputa', 'Disputa', 'defesas em disputas', g => g.defesasNaDisputa],
  ['Em jogo', 'Jogo', 'defesas em jogo', g => g.defesasEmJogo],
  ['Total', 'Total', 'total de defesas', g => g.defesas],
];
const DOS_COBRADORES = [
  ['Em jogo', 'Jogo', 'gols em jogo', c => c.emJogo.feitos, c => (c.emJogo.batidos ? deQuantos(c.emJogo) : '–')],
  ['Em disputa', 'Disputa', 'gols em disputa', c => c.emDisputa.feitos, c => (c.emDisputa.batidos ? deQuantos(c.emDisputa) : '–')],
  ['Gols', 'Gols', 'total de gols', c => c.feitos],
  ['Perdidos', 'Perd.', 'total de perdidos', c => c.perdidos],
];

/** "chave" identifica a tabela na ordem escolhida. "limite" é quem guarda, em "tela", quantas linhas aparecem. */
function tabelaDeJogadores({ chave, classe, quem, colunas, lista, desempate, limite, comTimes, grupos = '' }) {
  const { coluna, sentido } = ordemAtual(chave);
  const ordenada = ordenar(lista, coluna && colunas[coluna - 1][3], sentido, desempate);
  const cabecalho = colunas.map(([titulo, curto, nome], i) =>
    botaoDeOrdem(chave, i + 1, curto ? compridoOuCurto(titulo, curto) : titulo, nome),
  );
  const linhas = ordenada.slice(0, tela[limite]).map(jogador => {
    const times = comTimes && !filtros.a ? `<small>${esc(juntarComE(jogador.times))}</small>` : '';
    const celulas = colunas.map(([, , , valor, texto]) => `<span>${texto ? texto(jogador) : valor(jogador)}</span>`);
    return [
      `<div class="t ${classe}"><span><a class="k" href="${enderecoDoJogador(jogador.codigo, filtros)}">`,
      `${esc(jogadores[jogador.codigo].nome)}</a>${times}</span>${celulas.join('')}</div>`,
    ].join('');
  });
  const mostrarMais =
    lista.length > tela[limite]
      ? `<p style="padding-top:12px"><button data-mais="${limite}" class="go">Mostrar mais 20</button></p>`
      : '';
  const alto = `<div class="t ${classe} h">${botaoDeOrdem(chave, 0, quem, 'nome')}${cabecalho.join('')}</div>`;
  return tabela(grupos + alto, linhas.join('')) + mostrarMais;
}

const GRUPOS = [
  '<div class="t pgl h grp"><span></span><span>Em disputas</span>',
  `<span>${compridoOuCurto('Em jogo', 'Jogo')}</span>`,
  `<span>${compridoOuCurto('Defesas', 'Def.')}</span></div>`,
].join('');

function blocosDosGoleiros(lista) {
  const lances = cobrancas(lista);
  const doVasco = goleiros(lances, 'V');
  const adversarios = goleiros(lances, 'A').filter(goleiro => goleiro.defesas);
  const desempate = goleiro => goleiro.defesas * 100 + goleiro.disputas;
  const blocoDoVasco = doVasco.length && [
    '<section class="card w"><h2>Do Vasco</h2>',
    tabelaDeJogadores({
      chave: 'goleiros', classe: 'pgl', quem: 'Goleiro', colunas: DOS_GOLEIROS, lista: doVasco, desempate,
      limite: 'mostrados', grupos: GRUPOS,
    }),
    '</section>',
  ].join('');
  const blocoDosOutros = adversarios.length && [
    '<section class="card w"><h2>Adversários que mais defenderam</h2>',
    tabelaDeJogadores({
      chave: 'goleiros-contra', classe: 'pga', quem: 'Goleiro', colunas: DOS_ADVERSARIOS, lista: adversarios, desempate,
      limite: 'mostradosContra', comTimes: true,
    }),
    '</section>',
  ].join('');
  return (blocoDoVasco || '') + (blocoDosOutros || '');
}

function blocosDosCobradores(lista) {
  const lances = cobrancas(lista);
  const blocos = [
    ['Do Vasco', 'V', 'cobradores', 'mostrados'],
    ['Adversários', 'A', 'cobradores-contra', 'mostradosContra'],
  ].map(([titulo, lado, chave, limite]) => {
    const jogadoresDoLado = cobradores(lances, lado);
    if (!jogadoresDoLado.length) return '';
    const { emJogo, emDisputa } = placarDas(lances.filter(({ lance }) => lance.l == lado));
    const partes = [
      emJogo.batidos && `${deQuantos(emJogo)} em jogo`,
      emDisputa.batidos && `${deQuantos(emDisputa)} em disputas`,
    ].filter(Boolean);
    return [
      `<section class="card w"><h2>${titulo}</h2><p class="mut">Gols: ${juntarComE(partes)}</p>`,
      tabelaDeJogadores({
        chave, classe: 'pco', quem: 'Cobrador', colunas: DOS_COBRADORES, lista: jogadoresDoLado, limite,
        desempate: cobrador => cobrador.feitos * 100 - cobrador.perdidos, comTimes: lado == 'A',
      }),
      '</section>',
    ].join('');
  });
  const nota = '<p class="mut nt">Um pênalti perdido em jogo antigo pode faltar, se nenhuma fonte o citou.</p>';
  return blocos.some(Boolean) ? blocos.join('') + nota : '';
}
