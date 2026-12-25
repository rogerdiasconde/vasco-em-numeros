// Começo do site: busca os dados, monta tudo e mostra a tela pedida no endereço.

import './navegacao/botoes.js';
import './navegacao/campos.js';
import './navegacao/busca-e-teclado.js';
import './paginas/calendario-toque.js';
import './paginas/resumo-do-ano-dica.js';
import { mostrarAtualizacao } from './navegacao/atualizado.js';
import { abrirEndereco, desenhar } from './navegacao/tela.js';
import { guardarNoHistorico, rolagemGuardada } from './navegacao/voltar.js';
import { buscarDados } from './nucleo/arquivos.js';
import { guardarMeta, jogos, marcarFalta, montarDados } from './nucleo/dados.js';
import { $, juntarComE } from './nucleo/textos.js';
import { desenharGraficosDasRodadas } from './paginas/rodadas-graficos.js';
import { mostrarResultados } from './pecas/busca.js';
import { marcarBotoesDeCores } from './pecas/cores.js';
import { TENTAR_DE_NOVO } from './pecas/falta.js';
import { desenharGraficosDoRecorte } from './pecas/graficos-do-recorte.js';
import { ajustarMedidas } from './pecas/medidas.js';

/** Na ordem que montarDados recebe. */
const ARQUIVOS = [
  'jogos.json',
  'posicoes.json',
  'previstos.json',
  'cadastro.json',
  'datas.json',
  'temporadas.json',
  'jogadores.json',
  'gols.json',
  'disputas.json',
  'penaltis-perdidos.json',
  'cartoes.json',
];

/** O site abre sem estes arquivos: nome para o aviso e o que usar no lugar. Sem jogos ou cadastro, não abre. */
const SECUNDARIOS = {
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
const faltaram = [];

/** Espera pelos secundários, contada depois que jogos e cadastro chegam. Assim, conexão lenta não perde nada à toa. */
const PRAZO = 4000;
const pedidos = Object.fromEntries(ARQUIVOS.map(arquivo => [arquivo, buscarDados(arquivo)]));
const fimDoPrazo = Promise.all(ARQUIVOS.filter(arquivo => !SECUNDARIOS[arquivo]).map(arquivo => pedidos[arquivo])).then(
  () => new Promise(acabar => setTimeout(acabar, PRAZO)),
);

/** Lista onde se espera lista, e os mesmos campos nos outros. */
const mesmoFormato = (dados, modelo) =>
  Array.isArray(modelo)
    ? Array.isArray(dados)
    : dados && Object.keys(modelo).every(campo => dados?.[campo] && mesmoFormato(dados[campo], modelo[campo]));

async function buscarOuSeguirSem(arquivo) {
  if (!SECUNDARIOS[arquivo]) return pedidos[arquivo];
  const [nome, vazio] = SECUNDARIOS[arquivo];
  const dados = await Promise.race([pedidos[arquivo], fimDoPrazo]).catch(() => null);
  if (mesmoFormato(dados, vazio)) return dados;
  faltaram.push(nome);
  marcarFalta(arquivo);
  return vazio;
}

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

marcarBotoesDeCores();

// não segura a tela: se chegar depois, só completa a data
buscarDados('meta.json')
  .then(meta => {
    guardarMeta(meta);
    mostrarAtualizacao();
  })
  .catch(() => {});

Promise.all(ARQUIVOS.map(buscarOuSeguirSem))
  .finally(() => clearTimeout(avisoDeDemora))
  .then(partes => {
    montarDados(...partes);
    guardarNoHistorico();
    avisarFalta();
    abrirEndereco();
    // quem começou a buscar antes de os jogos chegarem
    if ($('#bg').open) mostrarResultados();
    if (rolagemGuardada()) scrollTo(0, rolagemGuardada());
  })
  .catch(() => {
    $('#m').innerHTML = '<div><p>Não consegui carregar os jogos. Confira a internet.</p>' + TENTAR_DE_NOVO + '</div>';
  });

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
