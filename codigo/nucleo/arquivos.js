// Arquivos da pasta dados/: quais o site lê ao abrir e como busca cada um.

/**
 * Arquivo novo entra aqui e em montarJogos ou montarLances, de dados.js. O site abre sem os secundários: cada um tem o
 * nome para o aviso e o que usar no lugar. Os que têm null são essenciais: sem eles, não abre. Arquivo vazio vale como
 * arquivo que faltou.
 */
export const ARQUIVOS = {
  'jogos.json': null,
  'cadastro.json': null,
  'posicoes.json': ['as posições do Brasileirão', []],
  'previstos.json': ['as datas previstas', []],
  'datas.json': ['as pausas e janelas do calendário', { pausas: [], janelas: [], trocasNoBrasil: [] }],
  'temporadas.json': ['as vagas e as posições na Série B', { vagas: {}, serieB: {} }],
  'jogadores.json': ['os nomes dos jogadores', {}],
  'gols.json': ['os autores dos gols', []],
  'disputas.json': ['as disputas de pênaltis', []],
  'penaltis-perdidos.json': ['os pênaltis perdidos', []],
  'cartoes.json': ['os cartões', []],
};

/**
 * Os lances: só são pedidos quando os jogos chegam, para não disputar a internet com eles. A tela abre antes, e as páginas
 * que dependem deles dizem que estão carregando.
 */
export const LANCES = ['jogadores.json', 'gols.json', 'disputas.json', 'penaltis-perdidos.json', 'cartoes.json'];

/** O único que pode vir vazio: as datas saem dele conforme os jogos são marcados. */
export const PODE_VIR_VAZIO = ['previstos.json'];

// Este arquivo é pedido com "?v=" e a versão do site (ver o index.html). Os dados usam a mesma versão, para o navegador
// não reaproveitar dados antigos com código novo.
const VERSAO = new URL(import.meta.url).search;

export async function buscarDados(arquivo) {
  // jogos e cadastro já foram pedidos pelo index.html
  const resposta = await (globalThis.adiantados?.[arquivo] || fetch('dados/' + arquivo + VERSAO));
  if (!resposta.ok) throw new Error(`${arquivo}: resposta ${resposta.status}`);
  return resposta.json();
}
