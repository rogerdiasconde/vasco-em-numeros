// Página de pênaltis: disputas (#penaltis), goleiros (#penaltis-goleiros) e cobradores (#penaltis-cobradores).

import { cobradores, cobrancas, goleiros, placarDas, teveDisputa, venceuADisputa } from '../calculos/penaltis.js';
import { ARQUIVOS_DOS_LANCES, falta, realizados } from '../nucleo/dados.js';
import { atende, endereco, enderecoDoJogo, filtros, pagina } from '../nucleo/endereco.js';
import { dataCompleta } from '../nucleo/datas.js';
import { faseCompleta, placarDaDisputa } from '../nucleo/jogo.js';
import { esc, juntarComE, plural } from '../nucleo/textos.js';
import { avisoDeFalta } from '../pecas/falta.js';
import { barraDeFiltros } from '../pecas/filtros.js';
import { compridoOuCurto, pontoDoCampeonato, tabela } from '../pecas/linhas.js';
import { tabelaDeJogadores } from '../pecas/tabela-de-jogadores.js';
import { botaoDeExplicacao, explicacao } from '../pecas/explicacao.js';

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
      `<b>${placarDaDisputa(jogo)}</b><span class="q ${resultado}" title="${dica}">${resultado}</span></div>`,
    ].join('');
  });
  return [
    `<section class="card w"><h2>${plural(jogos.length, 'disputa', 'disputas')}, ${plural(vencidas, 'vencida', 'vencidas')}</h2>`,
    semCobrancas ? '' : `<p class="mut">Gols nas cobranças: Vasco ${deQuantos(vasco)}, adversários ${deQuantos(adversarios)}</p>`,
    `${tabela('', linhas.join(''))}</section>${semCobrancas ? avisoDeFalta('as cobranças') : ''}`,
  ].join('');
}

// ---- goleiros e cobradores: tabelas com ordem à escolha

/** Colunas: ver tabela-de-jogadores.js. */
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

const PODE_FALTAR = 'Um pênalti perdido em jogo antigo pode faltar, se nenhuma fonte o citou.';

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
      `<section class="card w"><h2>${titulo}${botaoDeExplicacao(chave)}</h2>${explicacao(chave, PODE_FALTAR)}<p class="mut">Gols: ${juntarComE(partes)}</p>`,
      tabelaDeJogadores({
        chave, classe: 'pco', quem: 'Cobrador', colunas: DOS_COBRADORES, lista: jogadoresDoLado, limite,
        desempate: cobrador => cobrador.feitos * 100 - cobrador.perdidos, comTimes: lado == 'A',
      }),
      '</section>',
    ].join('');
  });
  return blocos.join('');
}
