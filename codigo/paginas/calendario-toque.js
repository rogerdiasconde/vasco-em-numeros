// Gestos do calendário: arrastar para o lado troca o mês; no celular, tocar no dia mostra o jogo embaixo.

import { previstosNoFiltro } from '../calculos/agenda.js';
import { jogos } from '../nucleo/dados.js';
import { atende, filtros } from '../nucleo/endereco.js';
import { $ } from '../nucleo/textos.js';
import { comBotaoDeGols } from '../pecas/gols.js';
import { tabelaDeJogos } from '../pecas/linhas.js';
import { ajustarMedidas } from '../pecas/medidas.js';

const semAnimacao = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

/** Arrastar para a esquerda (negativo) leva ao próximo mês. */
const botaoDoMes = sentido => $(`#m button[aria-label="${sentido < 0 ? 'Próximo mês' : 'Mês anterior'}"]`);

function trocarMes(sentido) {
  const botao = botaoDoMes(sentido);
  if (!botao || botao.disabled) return false;
  botao.click();
  requestAnimationFrame(() => {
    const novo = $('#m .mvm');
    if (!novo || semAnimacao()) return;
    const entrada = { transform: `translateX(${sentido < 0 ? 70 : -70}px)`, opacity: 0.35 };
    novo.animate([entrada, { transform: 'none', opacity: 1 }], { duration: 150, easing: 'ease-out' });
  });
  return true;
}

// ---- dedo ou mouse

/** { mes, x, y, inicio, dedo, arrastando, distancia } enquanto o dedo está na tela. */
let gesto = null;
let soltouEm = 0;

function voltarAoLugar() {
  if (gesto) {
    const { mes } = gesto;
    const posicao = mes.style.transform;
    mes.classList.remove('arr');
    mes.style.transform = '';
    if (posicao && !semAnimacao())
      mes.animate([{ transform: posicao }, { transform: 'none' }], { duration: 130, easing: 'ease-out' });
  }
  gesto = null;
}

document.addEventListener('pointerdown', e => {
  soltouEm = 0;
  // segundo dedo cancela
  if (gesto) {
    voltarAoLugar();
    return;
  }
  const mes = e.target.closest?.('.mvm');
  if (!mes || !e.isPrimary || e.button) return;
  // na lista, o mouse precisa poder selecionar texto
  if (e.pointerType == 'mouse' && !mes.classList.contains('cal')) return;
  gesto = {
    mes,
    x: e.clientX,
    y: e.clientY,
    inicio: e.timeStamp,
    dedo: e.pointerId,
    arrastando: false,
    distancia: 0,
  };
});

document.addEventListener('pointermove', e => {
  if (e.pointerId != gesto?.dedo) return;
  const { mes } = gesto;
  const dx = e.clientX - gesto.x;
  const dy = e.clientY - gesto.y;
  if (!gesto.arrastando) {
    // movimento para cima ou para baixo é rolagem da página
    if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
      gesto = null;
      return;
    }
    if (Math.abs(dx) < 10) return;
    gesto.arrastando = true;
    mes.classList.add('arr');
    try {
      mes.setPointerCapture(gesto.dedo);
    } catch (_) {}
  }
  gesto.distancia = dx;
  const botao = botaoDoMes(dx);
  // sem mês para aquele lado, resiste
  mes.style.transform = `translateX(${botao && !botao.disabled ? dx : dx / 5}px)`;
});

document.addEventListener('pointerup', e => {
  if (e.pointerId != gesto?.dedo) return;
  if (!gesto.arrastando) {
    gesto = null;
    return;
  }
  soltouEm = e.timeStamp;
  const { mes, distancia, inicio } = gesto;
  const longe = Math.abs(distancia) > Math.min(90, mes.clientWidth * 0.22);
  const velocidade = Math.abs(distancia) / Math.max(1, e.timeStamp - inicio);
  const rapido = Math.abs(distancia) > 30 && velocidade > 0.45;
  if (longe || rapido) {
    mes.classList.remove('arr');
    if (trocarMes(distancia)) {
      gesto = null;
      return;
    }
  }
  voltarAoLugar();
});

document.addEventListener('pointercancel', voltarAoLugar);

// soltar o dedo em cima de um dia não abre o dia
window.addEventListener(
  'click',
  e => {
    if (soltouEm && e.isTrusted && e.timeStamp - soltouEm < 400 && e.target.closest?.('.mvm')) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
    soltouEm = 0;
  },
  true,
);

document.addEventListener('dragstart', e => {
  if (e.target.closest?.('.cal.mvm')) e.preventDefault();
});

// ---- touchpad: cada movimento troca só um mês. Um intervalo de 180 ms começa outro movimento

const rolagem = { soma: 0, ultima: 0, jaTrocou: false };

document.addEventListener(
  'wheel',
  e => {
    if (!e.target.closest?.('.mvm') || e.ctrlKey || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    if (e.timeStamp - rolagem.ultima > 180) {
      rolagem.soma = 0;
      rolagem.jaTrocou = false;
    }
    rolagem.ultima = e.timeStamp;
    if (rolagem.jaTrocou) return;
    // deltaMode: alguns navegadores contam em linhas, não em px
    rolagem.soma += e.deltaX * (e.deltaMode ? 30 : 1);
    if (Math.abs(rolagem.soma) > 70) {
      rolagem.jaTrocou = true;
      trocarMes(-rolagem.soma);
    }
  },
  { passive: false },
);

// ---- celular: tocar no dia mostra o jogo embaixo. Tocar de novo esconde

document.addEventListener(
  'click',
  e => {
    const dia = e.target.closest('.cal a.d');
    if (!dia || innerWidth > 700) return;
    const [, data] = /--d-(\d{4}-\d\d-\d\d)/.exec(dia.getAttribute('href')) || [];
    if (!data) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const lugar = $('#dj');
    const jaAberto = dia.classList.contains('sl');
    document.querySelectorAll('.cal .sl').forEach(outro => outro.classList.remove('sl'));
    if (jaAberto) {
      lugar.innerHTML = '';
      return;
    }
    dia.classList.add('sl');
    const doDia = [...jogos, ...previstosNoFiltro()].filter(jogo => jogo.d == data && atende(jogo, filtros));
    lugar.innerHTML = comBotaoDeGols('', doDia) + tabelaDeJogos(doDia, {});
    ajustarMedidas();
  },
  true,
);
