// Datas. Dentro do código, a data é sempre um texto "AAAA-MM-DD".

const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
export const MESES = 'Janeiro Fevereiro Março Abril Maio Junho Julho Agosto Setembro Outubro Novembro Dezembro'.split(
  ' ',
);

// meio-dia, para o fuso e o horário de verão nunca mudarem o dia
const aoMeioDia = data => new Date(data + 'T12:00');

export const paraIso = dia =>
  [dia.getFullYear(), dia.getMonth() + 1, dia.getDate()].map(n => String(n).padStart(2, '0')).join('-');
/** Existe no calendário? 2026-02-31 não existe. */
export const ehData = texto => /^\d{4}-\d\d-\d\d$/.test(texto) && paraIso(aoMeioDia(texto)) == texto;
// o formato sueco é "AAAA-MM-DD"
const diaEmBrasilia = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' });
/** O dia em Brasília, como nos horários dos jogos, em qualquer lugar do mundo. */
export const hoje = () => diaEmBrasilia.format(new Date());
export const diasEntre = (inicio, fim) => Math.round((aoMeioDia(fim) - aoMeioDia(inicio)) / 864e5);

export function somarDias(data, dias) {
  const dia = aoMeioDia(data);
  dia.setDate(dia.getDate() + dias);
  return paraIso(dia);
}

/** 21/12/2025 */
export const dataCompleta = data => data.split('-').reverse().join('/');
/** 21/12 */
export const diaMes = data => data.slice(8) + '/' + data.slice(5, 7);
/** dom */
export const diaDaSemana = data => DIAS[aoMeioDia(data).getDay()];
/** dom 21/12 */
export const dataCurta = data => diaDaSemana(data) + ' ' + diaMes(data);

/** Recebe "MM-DD" e devolve "1º de março". */
export function diaPorExtenso(mesDia) {
  const dia = +mesDia.slice(3);
  return dia + (dia == 1 ? 'º' : '') + ' de ' + MESES[+mesDia.slice(0, 2) - 1].toLowerCase();
}
