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
import { guardarMeta, jogos, montarDados } from './nucleo/dados.js';
import { $ } from './nucleo/textos.js';
import { desenharGraficosDasRodadas } from './paginas/rodadas-graficos.js';
import { marcarBotoesDeCores } from './pecas/cores.js';
import { desenharGraficosDoRecorte } from './pecas/graficos-do-recorte.js';
import { ajustarMedidas } from './pecas/medidas.js';

/** Na ordem que montarDados recebe. */
const ARQUIVOS = ['jogos.json', 'posicoes.json', 'previstos.json', 'cadastro.json', 'datas.json', 'temporadas.json'];

marcarBotoesDeCores();

// não segura a tela: se chegar depois, só completa a data
buscarDados('meta.json')
  .then(meta => {
    guardarMeta(meta);
    mostrarAtualizacao();
  })
  .catch(() => {});

Promise.all(ARQUIVOS.map(buscarDados))
  .then(partes => {
    montarDados(...partes);
    guardarNoHistorico();
    abrirEndereco();
    if (rolagemGuardada()) scrollTo(0, rolagemGuardada());
  })
  .catch(() => {
    $('#m').innerHTML = '<p>Não consegui carregar os jogos. Recarregue a página.</p>';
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
