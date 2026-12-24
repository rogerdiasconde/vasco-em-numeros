// Busca de arquivos de dados.

// Este arquivo é pedido com "?v=" e a versão do site (ver o index.html). Os dados usam a mesma versão, para o navegador
// nunca juntar código novo com dados antigos.
const VERSAO = new URL(import.meta.url).search;

export const buscarDados = arquivo => fetch(arquivo + VERSAO).then(resposta => resposta.json());
