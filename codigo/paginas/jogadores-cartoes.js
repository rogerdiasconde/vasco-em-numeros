// Aba "Cartões" da página de jogadores: quem mais levou, e os técnicos à parte.

import { cartoesDosJogos, ehTecnico, porPessoa } from '../calculos/cartoes.js';
import { falta } from '../nucleo/dados.js';
import { plural } from '../nucleo/textos.js';
import { campoDeJogadores } from '../pecas/busca-de-jogadores.js';
import { avisoDeFalta } from '../pecas/falta.js';
import { tabelaDeJogadores } from '../pecas/tabela-de-jogadores.js';
import { botaoDeExplicacao, explicacao } from '../pecas/explicacao.js';

const COLUNAS = [
  ['Amarelos', 'Amar.', 'cartões amarelos', p => p.amarelos],
  ['2º amarelo', '2º am.', 'expulsões pelo segundo amarelo', p => p.segundos],
  ['Direto', '', 'vermelhos diretos', p => p.diretos],
];
const GRUPOS = '<div class="t pct h grp"><span></span><span></span><span>Vermelhos</span></div>';

const PODE_FALTAR = 'Um cartão pode faltar, se as fontes discordam ou nenhuma o citou.';

export function blocosDosCartoes(lista) {
  if (falta('cartoes.json')) return avisoDeFalta('todos os cartões');
  const lances = cartoesDosJogos(lista);
  if (!lances.length) return '<p>Nenhum cartão neste recorte.</p>';
  const desempate = pessoa => (pessoa.segundos + pessoa.diretos) * 1000 + pessoa.amarelos;
  const blocos = [
    ['Jogadores', false, 'cartoes', 'mostrados'],
    ['Técnicos', true, 'cartoes-tecnicos', 'mostradosContra'],
  ].map(([titulo, tecnicos, chave, limite]) => {
    const dele = lances.filter(({ cartao }) => ehTecnico(cartao.p) == tecnicos);
    if (!dele.length) return '';
    const quantos = tipo => dele.filter(({ cartao }) => cartao.k == tipo).length;
    const vermelhos = dele.length - quantos('A');
    return [
      `<section class="card w" data-limite="${limite}"><h2>${titulo}${botaoDeExplicacao(chave)}${tecnicos ? ' <small>desde 2019</small>' : ''}</h2>`,
      explicacao(chave, (tecnicos ? 'Técnicos passaram a levar cartão em 2019. ' : '') + PODE_FALTAR),
      `<p class="mut">${plural(quantos('A'), 'amarelo', 'amarelos')} e ${plural(vermelhos, 'vermelho', 'vermelhos')}</p>`,
      tabelaDeJogadores({
        chave, classe: 'pct', quem: tecnicos ? 'Técnico' : 'Jogador', colunas: COLUNAS, lista: porPessoa(dele), desempate,
        limite, comBusca: true, grupos: GRUPOS, comPosicao: !tecnicos,
      }),
      '</section>',
    ].join('');
  });
  return campoDeJogadores(porPessoa(lances).length) + blocos.join('');
}
