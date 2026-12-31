// Campos de busca (o geral, #bgi, e o das listas, #bs) e uso do teclado.

import { abrirMenuMais, menuMaisAberto } from './menu.js';
import { guardarBusca } from '../nucleo/preferencias.js';
import { $ } from '../nucleo/textos.js';
import { abrirBusca, mostrarResultados } from '../pecas/busca.js';
import { abrirSugestoes, filtrarLista } from '../pecas/lista-na-tela.js';

document.addEventListener('input', e => {
  if (e.target.id == 'bs') {
    filtrarLista();
    abrirSugestoes(true);
  }
  if (e.target.id == 'bgi') mostrarResultados();
});

// ---- busca das listas: #bl são as sugestões embaixo do campo

const sugestoesFechadas = () => $('#bl')?.hidden;

document.addEventListener('focusin', e => {
  if (e.target.id == 'bs') abrirSugestoes(sugestoesFechadas());
  else if (!e.target.closest('#bl')) abrirSugestoes(false);
});

document.addEventListener('click', e => {
  if (e.target.id == 'bs') {
    if (sugestoesFechadas()) abrirSugestoes(true);
  } else if (!e.target.closest('.bs') || e.target.closest('#bl a')) abrirSugestoes(false);
});

document.addEventListener('keydown', e => {
  const caixa = $('#bl');
  if (!caixa || !e.target.closest('.bs')) return;
  const sugestoes = [...caixa.children];
  const i = sugestoes.indexOf(document.activeElement);
  if (e.key == 'Escape' && !caixa.hidden) {
    e.preventDefault();
    $('#bs').focus();
    abrirSugestoes(false);
  } else if (e.key == 'ArrowDown' && (i >= 0 || e.target.id == 'bs')) {
    e.preventDefault();
    // abrir monta a lista de novo
    if (caixa.hidden) abrirSugestoes(true);
    caixa.children[Math.min(i + 1, caixa.children.length - 1)]?.focus();
  } else if (e.key == 'ArrowUp' && i >= 0) {
    e.preventDefault();
    (sugestoes[i - 1] || $('#bs')).focus();
  } else if (e.key == 'Tab' && !caixa.hidden) abrirSugestoes(false);
});

/** Enter abre o primeiro da lista. */
document.addEventListener('keydown', e => {
  if (e.key == 'Enter' && e.target.id == 'bs') $('#m :is(.full, [data-limite]:not([hidden])) .t:not(.h, [hidden]) .k')?.click();
});

// ---- busca geral: #bg é a janela e #bgr, os resultados

$('#bg').addEventListener('click', e => {
  const resultado = e.target.closest('#bgr a');
  if (resultado) guardarBusca(resultado.getAttribute('href'), resultado.querySelector('b').textContent);
  // toque fora da janela ou em um resultado
  if (e.target.id == 'bg' || resultado) $('#bg').close();
});

addEventListener('keydown', e => {
  if ($('#bg').open) teclaNaBusca(e);
  else if (e.key == 'Escape' && menuMaisAberto()) {
    abrirMenuMais(false);
    $('#mn').focus();
  }
  else if (e.key == '/' && !e.target.closest('input,select,textarea')) {
    e.preventDefault();
    abrirBusca();
  }
});

function teclaNaBusca(e) {
  const resultados = [...document.querySelectorAll('#bgr a')];
  if (!resultados.length) return;
  const i = resultados.indexOf(document.activeElement);
  if (e.key == 'ArrowDown') {
    e.preventDefault();
    resultados[Math.min(i + 1, resultados.length - 1)].focus();
  } else if (e.key == 'ArrowUp' && i >= 0) {
    e.preventDefault();
    (resultados[i - 1] || $('#bgi')).focus();
  } else if (e.key == 'Enter' && e.target.id == 'bgi' && e.target.value.trim()) {
    e.preventDefault();
    resultados[0].click();
  }
}
