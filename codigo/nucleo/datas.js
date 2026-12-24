export const dataCompleta = d => d.split('-').reverse().join('/');
const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
export const diaDaSemana = d => DIAS[new Date(d + 'T12:00').getDay()];
export const MESES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];
export const hoje = () => {
  const d = new Date();
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-');
};
export const paraIso = d =>
  [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-');
export const diasEntre = (a, b) => Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 864e5);
export const dataCurta = d => diaDaSemana(d) + ' ' + d.slice(8) + '/' + d.slice(5, 7);
export const diaMes = d => d.slice(8) + '/' + d.slice(5, 7);
export const somarDias = (d, n) => {
  const x = new Date(d + 'T12:00');
  x.setDate(x.getDate() + n);
  return paraIso(x);
};
export const diaPorExtenso = k =>
  +k.slice(3) + (+k.slice(3) == 1 ? 'º' : '') + ' de ' + MESES[+k.slice(0, 2) - 1].toLowerCase();
