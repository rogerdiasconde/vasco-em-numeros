// Cartões do Vasco. Quem leva dois amarelos tem duas linhas: o amarelo (A) e o vermelho pelo segundo (S).

/** Cartões de uma lista de jogos, como { cartao, jogo }. */
export const cartoesDosJogos = jogos => jogos.flatMap(jogo => (jogo.cartoes || []).map(cartao => ({ cartao, jogo })));

export const ehTecnico = codigo => codigo.startsWith('TE');
export const ehExpulsao = ({ cartao }) => cartao.k != 'A';

/** Por pessoa: { codigo, amarelos, segundos, diretos, lances }. */
export function porPessoa(lances) {
  const pessoas = new Map();
  for (const lance of lances) {
    const { p, k } = lance.cartao;
    if (!pessoas.has(p)) pessoas.set(p, { codigo: p, amarelos: 0, segundos: 0, diretos: 0, lances: [] });
    const pessoa = pessoas.get(p);
    pessoa[{ A: 'amarelos', S: 'segundos', D: 'diretos' }[k]]++;
    pessoa.lances.push(lance);
  }
  return [...pessoas.values()];
}
