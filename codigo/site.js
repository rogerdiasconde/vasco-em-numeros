import './navegacao/eventos.js';
import './paginas/calendario-toque.js';
import { mostrarAtualizacao } from './navegacao/atualizado.js';
import { abrirEndereco, desenhar } from './navegacao/tela.js';
import { atual, marcarHistorico, visitadas } from './navegacao/voltar.js';
import { guardarMeta, jogos, montar } from './nucleo/dados.js';
import { $ } from './nucleo/textos.js';
import { desenharGraficosDasRodadas } from './paginas/rodadas-graficos.js';
import { marcarBotoesDeCores } from './pecas/cores.js';
import { desenharGraficosDoRecorte } from './pecas/graficos-do-recorte.js';
import { ajustarMedidas } from './pecas/medidas.js';

let lw = 0;
addEventListener('resize', () => {
  if (innerWidth != lw) {
    lw = innerWidth;
    desenharGraficosDasRodadas();
    desenharGraficosDoRecorte();
    ajustarMedidas();
  }
});
document.fonts?.ready.then(() => ajustarMedidas());
marcarBotoesDeCores();
document.fonts
  .load('16px Archivo')
  .then(() => {
    if (jogos.length) desenhar();
  })
  .catch(() => {});
fetch('meta.json')
  .then(r => r.json())
  .then(m => {
    guardarMeta(m);
    mostrarAtualizacao();
  })
  .catch(() => {});
Promise.all(
  ['jogos.json', 'posicoes.json', 'previstos.json', 'cadastro.json', 'datas.json', 'temporadas.json'].map(u =>
    fetch(u).then(r => r.json()),
  ),
)
  .then(partes => {
    montar(...partes);
    marcarHistorico();
    abrirEndereco();
    if (visitadas[atual].y) scrollTo(0, visitadas[atual].y);
  })
  .catch(() => {
    $('#m').innerHTML = '<p>Não consegui carregar os jogos. Recarregue a página.</p>';
  });
