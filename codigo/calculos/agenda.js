// Próximos jogos, datas previstas e ritmo de jogos.

import { jogos, marcados, previstos, realizados } from '../nucleo/dados.js';
import { diasEntre, hoje, somarDias } from '../nucleo/datas.js';
import { filtros } from '../nucleo/endereco.js';
import { intervaloDeDatas } from '../nucleo/jogo.js';
import { guardarPreferencia, lerPreferencia } from '../nucleo/preferencias.js';

// ---- situação dos jogos marcados

/** O último dia possível já passou e o placar ainda não entrou. */
export const aguardaResultado = jogo => !jogo.s && !jogo.pj && intervaloDeDatas(jogo)[1] < hoje();

/** Jogos que ainda vão acontecer. O primeiro é o próximo jogo em todas as páginas. */
export const jogosPorVir = () => marcados.filter(jogo => !aguardaResultado(jogo));

// ---- datas previstas: aparecem com o botão "Campeonato inteiro"

export let campeonatoInteiro = lerPreferencia('inteiro');
export function alternarCampeonatoInteiro() {
  campeonatoInteiro = !campeonatoInteiro;
  guardarPreferencia('inteiro', campeonatoInteiro);
}

/** A data some quando o Vasco já saiu do campeonato ou quando os jogos reais daquela fase entraram. */
function aindaPodeAcontecer(data) {
  const doCampeonato = jogos.filter(jogo => jogo.c == data.c && jogo.t == data.t);
  if (doCampeonato.some(jogo => /[XWT]/.test(jogo.k || ''))) return false;
  const daFase = doCampeonato.filter(jogo => jogo.rd == data.rd);
  if (!daFase.length) return true;
  // "jg" existe só em ida e volta. A mesma regra está em motivo_para_sair, em ferramentas/conferir.py
  if (!data.jg || daFase.length > 1 || daFase[0].k) return false;
  const datasDaFase = previstos.filter(outra => outra.c == data.c && outra.t == data.t && outra.rd == data.rd);
  // a data do jogo marcado já saiu do arquivo: a que sobrou é a do outro jogo
  if (datasDaFase.length == 1) return true;
  // o jogo marcado ocupa a data mais perto dele. Se der empate, a da ida
  const distancia = outra => Math.abs(diasEntre(outra.d, daFase[0].d));
  const ocupada = datasDaFase.reduce((a, b) => (distancia(b) < distancia(a) ? b : a));
  return data != ocupada;
}

export const previstosDeHojeEmDiante = () => {
  const dia = hoje();
  return previstos.filter(data => data.d >= dia && aindaPodeAcontecer(data));
};

/** Data prevista não tem adversário nem mando: com esses filtros, nenhuma aparece. */
export function previstosNoFiltro(escolhidos = filtros) {
  if (!campeonatoInteiro || Object.keys(escolhidos).some(filtro => !'cdt'.includes(filtro))) return [];
  return previstosDeHojeEmDiante().filter(data =>
    Object.entries(escolhidos).every(([filtro, valor]) => data[filtro] == valor),
  );
}

// ---- semana livre

/**
 * Cada jogo é de meio de semana (terça a quinta) ou de fim de semana (sexta a segunda).
 * Esta conta numera essas metades em ordem: vizinhas têm números seguidos. 04/01/2005 foi uma terça.
 */
function metadeDaSemana(data) {
  const dias = diasEntre('2005-01-04', data);
  return 2 * Math.floor(dias / 7) + (dias % 7 >= 3 ? 1 : 0);
}

/**
 * Junta as datas em sequências sem semana livre: { inicio, fim, jogos, anterior }.
 * Pular uma metade da semana dá uma semana livre e começa outra sequência.
 * "anterior" é o dia do último jogo antes da folga. A primeira sequência não tem.
 */
export function sequenciasSemFolga(datas) {
  const sequencias = [];
  for (const data of [...new Set(datas)].sort()) {
    const ultima = sequencias.at(-1);
    if (ultima && metadeDaSemana(data) - metadeDaSemana(ultima.fim) < 2) {
      ultima.fim = data;
      ultima.jogos++;
    } else sequencias.push({ inicio: data, fim: data, jogos: 1, anterior: ultima?.fim });
  }
  return sequencias;
}

/** Semanas livres entre as sequências, do primeiro ao último dia: { inicio, fim }. */
export const semanasLivres = sequencias =>
  sequencias.slice(1).map(({ anterior, inicio }) => ({ inicio: somarDias(anterior, 1), fim: somarDias(inicio, -1) }));

/** Dias com jogo na temporada. Com "Campeonato inteiro", também as datas previstas. */
export const diasDeJogo = temporada =>
  [...jogos, ...(campeonatoInteiro ? previstosDeHojeEmDiante() : [])]
    .filter(jogo => jogo.t == temporada)
    .map(jogo => jogo.d);

/** Maior sequência sem folga em uma temporada: { jogos, temporada }. */
export function recordeSemFolga() {
  let recorde = { jogos: 0 };
  for (const temporada of new Set(realizados.map(jogo => jogo.t))) {
    const datas = realizados.filter(jogo => jogo.t == temporada).map(jogo => jogo.d);
    for (const { jogos } of sequenciasSemFolga(datas)) if (jogos > recorde.jogos) recorde = { jogos, temporada };
  }
  return recorde;
}
