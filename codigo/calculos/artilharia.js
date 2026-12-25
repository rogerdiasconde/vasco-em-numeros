// Quem fez os gols. Gol contra não conta para ninguém, e disputa de pênaltis não entra.

import { jogadores } from '../nucleo/dados.js';

/** Gols de uma lista de jogos, como { gol, jogo }. "lado" é V (do Vasco) ou A (do adversário). */
export const golsDosJogos = (jogos, lado) =>
  jogos.flatMap(jogo => (jogo.gols || []).filter(gol => gol.l == lado).map(gol => ({ gol, jogo })));

export const ehContra = ({ gol }) => gol.k == 'C';

/** Gols de um jogador a favor de um lado, sem os contra. */
export const golsDoJogador = (codigo, jogos, lado) =>
  golsDosJogos(jogos, lado).filter(lance => lance.gol.p == codigo && !ehContra(lance));

/** Por código: { pelo, contra }, com os gols de cada um nos dois lados. Lê os jogos uma vez só. */
export function golsDeTodos(jogos) {
  const porJogador = new Map();
  for (const { gols = [] } of jogos) {
    for (const { p, k, l } of gols) {
      if (!p || k == 'C') continue;
      if (!porJogador.has(p)) porJogador.set(p, { pelo: 0, contra: 0 });
      porJogador.get(p)[l == 'V' ? 'pelo' : 'contra']++;
    }
  }
  return porJogador;
}

export const quantosDoTipo = (lances, tipo) => lances.filter(({ gol }) => gol.k == tipo).length;

/** Os times pelos quais marcou contra o Vasco, na ordem. */
export const timesDosGols = lances => [...new Set(lances.map(({ jogo }) => jogo.a))];

/**
 * Do maior ao menor: { codigo, lugar, lances }. Empatados têm o mesmo lugar e ficam em ordem alfabética.
 */
export function artilheiros(jogos, lado) {
  const porAutor = new Map();
  for (const lance of golsDosJogos(jogos, lado)) {
    if (ehContra(lance) || !lance.gol.p) continue;
    if (!porAutor.has(lance.gol.p)) porAutor.set(lance.gol.p, []);
    porAutor.get(lance.gol.p).push(lance);
  }
  const nome = ({ codigo }) => jogadores[codigo].nome;
  const lista = [...porAutor]
    .map(([codigo, lances]) => ({ codigo, lances }))
    .sort((a, b) => b.lances.length - a.lances.length || nome(a).localeCompare(nome(b), 'pt'));
  lista.forEach((jogador, i) => {
    const anterior = lista[i - 1];
    jogador.lugar = anterior?.lances.length == jogador.lances.length ? anterior.lugar : i + 1;
  });
  return lista;
}

const POSICOES = { 'Lateral-direito': 'Lateral', 'Lateral-esquerdo': 'Lateral' };
/** "Defensor" e "Meio-campista" são gerais demais: melhor não dizer nada. */
const GERAIS = ['Defensor', 'Meio-campista'];
export function posicaoDe(codigo) {
  const { posicao } = jogadores[codigo];
  return !posicao || GERAIS.includes(posicao) ? '' : POSICOES[posicao] || posicao;
}
