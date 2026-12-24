// "Jogos muito próximos": datas de campeonatos diferentes que caem juntas ou quase.

import { previstosDeHojeEmDiante } from '../calculos/agenda.js';
import { marcados } from '../nucleo/dados.js';
import { dataCurta, diasEntre, hoje } from '../nucleo/datas.js';
import { confronto, faseCompleta, intervaloDeDatas } from '../nucleo/jogo.js';
import { esc } from '../nucleo/textos.js';
import { provisorio, tabela } from '../pecas/linhas.js';

/** "dia" é qualquer dia do mês que está na tela. */
export function jogosProximos(dia) {
  const doPeriodo = [...marcados.filter(jogo => jogo.d >= hoje()), ...previstosDeHojeEmDiante()].filter(
    jogo => Math.abs(diasEntre(jogo.d, dia)) < 50,
  );
  const doMes = paresProximos(doPeriodo).filter(par => par.data.slice(0, 7) == dia.slice(0, 7));
  if (!doMes.length) return '';
  return [
    '<section class="card"><h2>Jogos muito próximos</h2>',
    tabela('', doMes.map(par => par.linha).join('')),
    '<p class="mut" style="padding-top:10px">As datas previstas podem mudar.</p></section>',
  ].join('');
}

function paresProximos(jogos) {
  const pares = jogos.flatMap((jogo, i) => jogos.slice(i + 1).map(outro => compararDatas(jogo, outro)));
  return pares.filter(Boolean).sort((a, b) => a.data.localeCompare(b.data));
}

function compararDatas(jogo, outro) {
  // dois jogos já marcados não têm o que avisar
  if ((!jogo.pj && !outro.pj) || jogo.c == outro.c) return null;
  const [antes, depois] = [jogo, outro]
    .map(j => ({ jogo: j, datas: intervaloDeDatas(j) }))
    .sort((a, b) => a.datas[0].localeCompare(b.datas[0]));
  const [inicio, fim] = antes.datas;
  const [inicioDoOutro, fimDoOutro] = depois.datas;
  const juntos = inicioDoOutro <= fim;
  const distancia = diasEntre(inicio, fimDoOutro);
  if (!juntos && distancia > 2) return null;

  const datasCertas = inicio == fim && inicioDoOutro == fimDoOutro;
  let aviso = distancia == 1 ? 'Dias seguidos' : 'Só 1 dia de folga';
  if (juntos) aviso = datasCertas ? 'Mesmo dia' : 'Pode ser no mesmo dia';
  const linha =
    `<div class="t cx"><span class="${juntos ? 'al' : ''}">${aviso}</span>` +
    `<span>${descrever(antes.jogo)}</span><span>${descrever(depois.jogo)}</span></div>`;
  return { data: inicioDoOutro, linha };
}

function descrever(jogo) {
  const data = provisorio(jogo.pj || jogo.j, dataCurta(jogo.d) + (jogo.j ? ', a confirmar' : ''));
  const quem = jogo.pj ? (jogo.se ? ' (se avançar)' : '') : ', ' + confronto(jogo);
  return `${data} · <b>${esc(jogo.c)}</b>, ${esc(faseCompleta(jogo))}${quem}`;
}
