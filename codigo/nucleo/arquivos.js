// Busca de arquivos da pasta dados/.

// Este arquivo é pedido com "?v=" e a versão do site (ver o index.html). Os dados usam a mesma versão, para o navegador
// não reaproveitar dados antigos com código novo.
const VERSAO = new URL(import.meta.url).search;

export async function buscarDados(arquivo) {
  const resposta = await fetch('dados/' + arquivo + VERSAO);
  if (!resposta.ok) throw new Error(`${arquivo}: resposta ${resposta.status}`);
  return resposta.json();
}
