// Começo do site: busca os dados, monta tudo e mostra a tela pedida no endereço.

import './navegacao/botoes.js';
import './navegacao/campos.js';
import './navegacao/busca-e-teclado.js';
import './paginas/calendario-toque.js';
import './paginas/resumo-do-ano-dica.js';
import { mostrarAtualizacao } from './navegacao/atualizado.js';
import { abrirEndereco, completarTela, desenhar } from './navegacao/tela.js';
import { guardarNoHistorico, rolagemGuardada } from './navegacao/voltar.js';
import { ARQUIVOS, buscarDados, LANCES, PODE_VIR_VAZIO } from './nucleo/arquivos.js';
import { guardarMeta, jogos, marcarFalta, montarJogos, montarLances } from './nucleo/dados.js';
import { $, juntarComE } from './nucleo/textos.js';
import { desenharGraficosDasRodadas } from './paginas/rodadas-graficos.js';
import { mostrarResultados } from './pecas/busca.js';
import { TENTAR_DE_NOVO } from './pecas/falta.js';
import { desenharGraficosDoRecorte } from './pecas/graficos-do-recorte.js';
import { ajustarMedidas } from './pecas/medidas.js';

const faltaram = [];

/** Espera pelos secundários, contada depois que jogos e cadastro chegam. Assim, conexão lenta não perde nada à toa. */
const PRAZO = 4000;
/** Os lances podem demorar mais: a tela já está aberta. */
const PRAZO_DOS_LANCES = 10000;
/** Se os lances vierem logo, a tela já abre com eles, sem ser desenhada duas vezes. */
const ESPERA_CURTA = 80;

const esperar = tempo => new Promise(acabar => setTimeout(acabar, tempo));
const PRIMEIROS = Object.keys(ARQUIVOS).filter(arquivo => !LANCES.includes(arquivo));
const pedidos = Object.fromEntries(PRIMEIROS.map(arquivo => [arquivo, buscarDados(arquivo)]));
const essenciais = Promise.all(PRIMEIROS.filter(arquivo => !ARQUIVOS[arquivo]).map(arquivo => pedidos[arquivo]));
const fimDoPrazo = essenciais.then(() => esperar(PRAZO));

const temConteudo = dados => !!dados && Object.keys(dados).length > 0;
/** Lista onde se espera lista, e os mesmos campos nos outros, com alguma coisa dentro. */
const mesmoFormato = (dados, modelo, podeVazio) =>
  (podeVazio || temConteudo(dados)) &&
  (Array.isArray(modelo)
    ? Array.isArray(dados)
    : dados && Object.keys(modelo).every(campo => dados?.[campo] && mesmoFormato(dados[campo], modelo[campo])));

async function buscarOuSeguirSem(arquivo, prazo = fimDoPrazo) {
  if (!ARQUIVOS[arquivo]) {
    const essencial = await pedidos[arquivo];
    if (!temConteudo(essencial)) throw new Error(`${arquivo}: vazio`);
    return essencial;
  }
  const [nome, vazio] = ARQUIVOS[arquivo];
  const dados = await Promise.race([pedidos[arquivo], prazo]).catch(() => null);
  if (mesmoFormato(dados, vazio, PODE_VIR_VAZIO.includes(arquivo))) return dados;
  faltaram.push(nome);
  marcarFalta(arquivo);
  return vazio;
}

const buscarTodos = async (arquivos, prazo) =>
  Object.fromEntries(
    await Promise.all(arquivos.map(async arquivo => [arquivo, await buscarOuSeguirSem(arquivo, prazo)])),
  );

const lances = essenciais.then(() => {
  for (const arquivo of LANCES) pedidos[arquivo] = buscarDados(arquivo);
  return buscarTodos(LANCES, esperar(PRAZO_DOS_LANCES));
});
// sem os jogos, quem avisa é o "catch" de abrir()
lances.catch(() => {});

function avisarFalta() {
  if (!faltaram.length) return;
  const aviso = `Não consegui carregar ${juntarComE(faltaram)}. Recarregue a página.`;
  $('#m').insertAdjacentHTML('beforebegin', `<p id="falta" role="status">${aviso}</p>`);
}

/** Continua esperando: se os dados chegarem, a tela abre sozinha. */
const DEMORA = 10000;
const avisoDeDemora = setTimeout(() => {
  $('#m').innerHTML = '<div><p>Está demorando. A internet pode estar lenta.</p>' + TENTAR_DE_NOVO + '</div>';
}, DEMORA);

// não segura a tela: se chegar depois, só completa a data
buscarDados('meta.json')
  .then(meta => {
    guardarMeta(meta);
    mostrarAtualizacao();
  })
  .catch(() => {});

/** Abre a tela com os jogos e a completa quando os lances chegam. */
async function abrir() {
  montarJogos(await buscarTodos(PRIMEIROS));
  clearTimeout(avisoDeDemora);
  let vieram = await Promise.race([lances, esperar(ESPERA_CURTA)]);
  if (vieram) montarLances(vieram);
  guardarNoHistorico();
  const rolagem = rolagemGuardada();
  abrirEndereco();
  // quem começou a buscar antes de os jogos chegarem
  if ($('#bg').open) mostrarResultados();
  if (rolagem) scrollTo(0, rolagem);
  if (!vieram) {
    const [tela, altura] = [location.hash, scrollY];
    vieram = await lances;
    montarLances(vieram);
    completarTela();
    if ($('#bg').open && document.activeElement?.id == 'bgi') mostrarResultados();
    // a página ainda era curta para voltar ao ponto de antes
    if (rolagem && location.hash == tela && scrollY == altura) scrollTo(0, rolagem);
  }
  avisarFalta();
}

abrir()
  .catch(() => {
    clearTimeout(avisoDeDemora);
    $('#m').innerHTML = '<div><p>Não consegui carregar os jogos. Confira a internet.</p>' + TENTAR_DE_NOVO + '</div>';
  })
  // para os testes: nada mais vai mudar sozinho
  .finally(() => (document.documentElement.dataset.pronto = ''));

// a letra do site muda a largura dos textos: mede e desenha de novo quando ela chega
document.fonts?.ready.then(() => ajustarMedidas());
document.fonts
  .load('16px Archivo')
  .then(() => {
    if (jogos.length) desenhar();
  })
  .catch(() => {});

let larguraAnterior = 0;
addEventListener('resize', () => {
  // no celular, a barra do navegador muda a altura a toda hora. Só a largura interessa
  if (innerWidth == larguraAnterior) return;
  larguraAnterior = innerWidth;
  desenharGraficosDasRodadas();
  desenharGraficosDoRecorte();
  ajustarMedidas();
});
