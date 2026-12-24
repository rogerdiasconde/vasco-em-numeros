// Botão "Cores para daltonismo". A escolha vale antes de a tela aparecer: ver o script do index.html.

import { guardarPreferencia } from '../nucleo/preferencias.js';
import { desenharLinhas } from '../paginas/rodadas-linhas.js';

const pagina = document.documentElement;

export function marcarBotoesDeCores() {
  for (const botao of document.querySelectorAll('[data-dal]'))
    botao.setAttribute('aria-pressed', pagina.classList.contains('dal'));
}

document.addEventListener('click', e => {
  if (!e.target.closest('[data-dal]')) return;
  guardarPreferencia('dal', pagina.classList.toggle('dal'));
  marcarBotoesDeCores();
  // o tracejado das linhas é do desenho, não do estilo
  desenharLinhas();
});
