// Conflitos de datas: jogos por vir, ou datas previstas, que não cabem com o intervalo mínimo entre partidas.

import { diasEntre } from '../nucleo/datas.js';
import { intervaloDeDatas } from '../nucleo/jogo.js';
import { jogosPorVir, previstosDeHojeEmDiante } from './agenda.js';

/** Horas entre o fim de uma partida e o começo da outra. As fontes estão em docs/regras-do-produto.md. */
export const INTERVALO_MINIMO = 66;
const INTERVALO_NO_CARIOCA = 60;
const DURACAO = 2;

const emHoras = horario => +horario.slice(0, 2) + horario.slice(3) / 60;

/**
 * Conflito é quando nenhuma combinação dos dias possíveis respeita o intervalo. Apertado é quando só parte delas serve.
 * Devolve { antes, depois, minimo, maximo, horas, apertado }, com a menor e a maior distância em dias. "horas" só existe
 * quando os dois horários estão marcados. Até 2 dias de distância nunca dá. Com 3, depende dos horários. Com 4, sempre dá.
 */
function comparar(jogo, outro) {
  const [antes, depois] = [jogo, outro].sort((a, b) => intervaloDeDatas(a)[0].localeCompare(intervaloDeDatas(b)[0]));
  const [inicio, fim] = intervaloDeDatas(antes);
  const [inicioDoOutro, fimDoOutro] = intervaloDeDatas(depois);
  const maximo = Math.max(diasEntre(inicio, fimDoOutro), diasEntre(inicioDoOutro, fim));
  const minimo = Math.max(0, diasEntre(fim, inicioDoOutro));
  if (minimo > 3 || (minimo == 3 && maximo > 3)) return null;
  const horas =
    antes.h && depois.h && minimo == maximo ? maximo * 24 + emHoras(depois.h) - emHoras(antes.h) - DURACAO : null;
  const exigido = antes.c == 'Carioca' && depois.c == 'Carioca' ? INTERVALO_NO_CARIOCA : INTERVALO_MINIMO;
  if (minimo == 3 && (horas == null || horas >= exigido)) return null;
  return { antes, depois, minimo, maximo, horas, apertado: minimo < 3 && maximo > 2 };
}

/** Conflitos e apertados, em ordem de data. Não depende dos filtros nem do botão "Campeonato inteiro". */
export function conflitosDeDatas() {
  const lista = [...jogosPorVir(), ...previstosDeHojeEmDiante()];
  return lista
    .flatMap((jogo, i) => lista.slice(i + 1).map(outro => comparar(jogo, outro)))
    .filter(Boolean)
    .sort((a, b) => a.antes.d.localeCompare(b.antes.d));
}
