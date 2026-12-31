// Página dos artilheiros: do Vasco (#jogadores) e dos gols sofridos (#jogadores-contra). Cartões: #jogadores-cartoes.

import { artilheiros, ehContra, golsDosJogos, posicaoDe, quantosDoTipo, timesDosGols } from '../calculos/artilharia.js';
import { falta, jogadores, realizados } from '../nucleo/dados.js';
import { atende, endereco, enderecoDoJogador, filtros, pagina, tela } from '../nucleo/endereco.js';
import { esc, juntarComE, plural } from '../nucleo/textos.js';
import { blocosDosCartoes } from './jogadores-cartoes.js';
import { campoDeJogadores, escondida } from '../pecas/busca-de-jogadores.js';
import { avisoDeFalta } from '../pecas/falta.js';
import { barraDeFiltros } from '../pecas/filtros.js';
import { compridoOuCurto, tabela } from '../pecas/linhas.js';
import { botaoDeExplicacao, explicacao } from '../pecas/explicacao.js';

export function paginaJogadores() {
  const cartoes = pagina == 'jogadores-cartoes';
  const contra = pagina == 'jogadores-contra';
  const lado = contra ? 'A' : 'V';
  const lista = realizados.filter(jogo => atende(jogo, filtros));
  const aba = (nome, texto, atual) =>
    `<a href="${endereco(nome, filtros)}" ${atual ? 'aria-current="true"' : ''}>${texto}</a>`;
  const assunto = cartoes ? 'Cartões do Vasco' : 'Gols';
  const alto = [
    `<div><h1>Jogadores</h1><p class="mut">${assunto}${filtros.t ? '' : ' desde 2006'}</p></div>`,
    '<div class="seg" role="group" aria-label="O que mostrar">',
    aba('jogadores', 'Gols do Vasco', !contra && !cartoes) +
      aba('jogadores-contra', 'Gols sofridos', contra) +
      aba('jogadores-cartoes', 'Cartões', cartoes) + '</div>',
    barraDeFiltros(['t', 'c', 'a', 'm']),
  ].join('');
  if (cartoes) return alto + blocosDosCartoes(lista);
  if (falta('gols.json')) return alto + avisoDeFalta('os autores dos gols');
  const gols = golsDosJogos(lista, lado);
  if (!gols.length) return alto + '<p>Nenhum gol neste recorte.</p>';

  const todos = artilheiros(lista, lado);
  const mostrarMais =
    todos.length > tela.mostrados
      ? '<p class="pe"><button id="mais" class="go">Mostrar mais 20</button></p>'
      : '';
  const cabecalho = [
    '<div class="t art h"><span></span><span>Jogador</span><span>Gols</span>',
    `<span>${compridoOuCurto('De pênalti', 'Pên.')}</span><span>${compridoOuCurto('De falta', 'Falta')}</span></div>`,
  ].join('');
  const linhas = todos.map((jogador, i) => linhaDoArtilheiro(jogador, contra, escondida(i, 'mostrados')));
  return [
    `${alto}${campoDeJogadores(todos.length)}<section class="card w" data-limite="mostrados"><h2>Artilheiros${botaoDeExplicacao('artilheiros')}</h2>`,
    explicacao('artilheiros', 'Gols em disputa de pênaltis não contam.'),
    `<p class="mut">${deQuemSaoOsGols(gols, todos.length)}</p>`,
    `${tabela(cabecalho, linhas.join(''))}${mostrarMais}</section>`,
  ].join('');
}

/** "1873 gols: 1839 de 289 jogadores e 34 contra". A soma sempre fecha com o placar. */
function deQuemSaoOsGols(gols, quantosJogadores) {
  const contra = gols.filter(ehContra).length;
  const semAutor = gols.filter(lance => !ehContra(lance) && !lance.gol.p).length;
  const partes = [
    quantosJogadores && `${gols.length - contra - semAutor} de ${plural(quantosJogadores, 'jogador', 'jogadores')}`,
    contra && `${contra} contra, ${pagina == 'jogadores-contra' ? 'do Vasco' : 'dos adversários'}`,
    semAutor && `${semAutor} com autor a confirmar`,
  ].filter(Boolean);
  return `${plural(gols.length, 'gol', 'gols')}: ${juntarComE(partes)}`;
}

/** "gols de 2023 a 2025" */
function anosDosGols(lances) {
  const [primeiro, ultimo] = [lances[0].jogo.t, lances.at(-1).jogo.t];
  return primeiro == ultimo ? `gols em ${primeiro}` : `gols de ${primeiro} a ${ultimo}`;
}

function linhaDoArtilheiro({ codigo, lugar, lances }, contra, esconder) {
  const detalhes = [
    posicaoDe(codigo),
    contra && !filtros.a && juntarComE(timesDosGols(lances)),
    !filtros.t && anosDosGols(lances),
  ].filter(Boolean);
  const link = enderecoDoJogador(codigo, filtros);
  return [
    `<div class="t art"${esconder}><span>${lugar}</span>`,
    `<span><a class="k" href="${link}">${esc(jogadores[codigo].nome)}</a><small>${esc(detalhes.join(', '))}</small></span>`,
    `<b>${lances.length}</b><span>${quantosDoTipo(lances, 'P')}</span><span>${quantosDoTipo(lances, 'F')}</span></div>`,
  ].join('');
}
