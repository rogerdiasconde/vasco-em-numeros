// Caixinha da linha do tempo do Resumo do ano: o jogo ou o técnico mais perto do dedo ou do mouse.

import { enderecoDoJogo, jogoDoEndereco } from '../nucleo/endereco.js';
import { confronto } from '../nucleo/jogo.js';
import { $, esc } from '../nucleo/textos.js';
import { centralizarDica } from '../pecas/graficos.js';

const ALCANCE = 14;

function jogoMaisPerto(linha, x) {
  let melhor = null;
  let menor = Infinity;
  for (const marca of linha.querySelectorAll('.yg')) {
    const distancia = Math.abs(marca.getBoundingClientRect().left + 3 - x);
    if (distancia < menor) [melhor, menor] = [marca, distancia];
  }
  return menor <= ALCANCE ? melhor : null;
}

const tecnicoNoPonto = (linha, x) =>
  [...linha.querySelectorAll('.yk')].find(faixa => {
    const { left, right } = faixa.getBoundingClientRect();
    return x >= left && x <= right;
  });

function textoDoJogo(marca) {
  const jogo = jogoDoEndereco(marca.getAttribute('href'));
  // o navegador desfaz a proteção ao ler o atributo: precisa proteger de novo
  const [detalhe, prevista] = [esc(marca.dataset.t), esc(marca.dataset.p)];
  if (!jogo) return `<b>${prevista}</b><br>${detalhe}`;
  const tecnico = jogo.n ? '<br>' + esc(jogo.n) : '';
  return `<a href="#${enderecoDoJogo(jogo)}"><b>${confronto(jogo)}</b></a><br>${detalhe}${tecnico}`;
}

function mostrarDica(e) {
  const area = $('#ano .ya');
  if (!area) return;
  const dica = area.querySelector('.tp');
  const linha = e.target.closest?.('.yj .yt');
  if (!linha) {
    // dentro da caixinha há um link: ela precisa continuar aberta
    if (!e.target.closest?.('#ano .tp')) dica.hidden = true;
    return;
  }
  const marca = jogoMaisPerto(linha, e.clientX);
  const faixa = !marca && tecnicoNoPonto(linha, e.clientX);
  if (!marca && !faixa) {
    dica.hidden = true;
    return;
  }
  const canto = area.getBoundingClientRect();
  const alvo = (marca || linha).getBoundingClientRect();
  dica.innerHTML = marca ? textoDoJogo(marca) : `<b>${esc(faixa.dataset.n)}</b><br>${esc(faixa.dataset.q)}`;
  dica.hidden = false;
  dica.style.top = alvo.bottom - canto.top + (marca ? 4 : -4) + 'px';
  centralizarDica(dica, (marca ? alvo.left : e.clientX) - canto.left, canto.width);
}

document.addEventListener('pointermove', e => {
  if (e.pointerType == 'mouse') mostrarDica(e);
});
document.addEventListener('pointerdown', mostrarDica);

// apontar para um técnico destaca as passagens dele na linha
document.addEventListener('pointerover', e => {
  const area = $('#ano .ya');
  if (!area) return;
  const quadro = e.pointerType == 'mouse' && e.target.closest?.('#ano [data-tn]');
  area.classList.toggle('foco', !!quadro);
  for (const faixa of area.querySelectorAll('.yk'))
    faixa.classList.toggle('on', !!quadro && faixa.dataset.n == quadro.dataset.tn);
});
