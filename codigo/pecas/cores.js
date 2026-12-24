import { guardarPreferencia } from '../nucleo/preferencias.js';
import { desenharLinhas } from '../paginas/rodadas-graficos.js';

export const marcarBotoesDeCores = () =>
  document
    .querySelectorAll('[data-dal]')
    .forEach(b => b.setAttribute('aria-pressed', document.documentElement.classList.contains('dal')));
document.addEventListener('click', e => {
  if (!e.target.closest('[data-dal]')) return;
  guardarPreferencia('dal', document.documentElement.classList.toggle('dal'));
  marcarBotoesDeCores();
  desenharLinhas();
});
