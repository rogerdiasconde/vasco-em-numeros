// Endereço do calendário: #calendario-mes-2026-05-01 ou #calendario-lista-2026-05-01, com os filtros depois.

import { jogosPorVir } from '../calculos/agenda.js';
import { hoje } from '../nucleo/datas.js';
import { endereco, filtros, pagina } from '../nucleo/endereco.js';

/** { forma: 'mes' ou 'lista', dia }. Sem data no endereço, abre no mês do próximo jogo. */
export function lerCalendario() {
  // "semana" não existe mais, mas o link antigo continua abrindo no mês certo
  const partes = /^calendario(?:-(mes|semana|lista))?(?:-(\d{4})-(\d\d)(?:-(\d\d))?)?$/.exec(pagina) || [];
  const [, forma, ano, mes, dia = '01'] = partes;
  const [proximo] = jogosPorVir();
  return {
    forma: forma == 'lista' ? 'lista' : 'mes',
    dia: ano ? `${ano}-${mes}-${dia}` : proximo?.d || hoje(),
  };
}

/** "calendario-mes-2026-13-01" não existe. */
export const mesNaoExiste = () => !/-(0[1-9]|1[0-2])-/.test(lerCalendario().dia);

export const enderecoDoCalendario = (forma, dia, filtrosDoLink = filtros) =>
  endereco(`calendario-${forma}-${dia}`, filtrosDoLink);
