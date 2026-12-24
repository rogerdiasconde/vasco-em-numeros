// Endereço do calendário: #calendario-mes-2026-05-01 ou #calendario-lista-2026-05-01, com os filtros depois.

import { marcados } from '../nucleo/dados.js';
import { hoje } from '../nucleo/datas.js';
import { endereco, filtros, pagina } from '../nucleo/endereco.js';

/** { forma: 'mes' ou 'lista', dia }. Sem data no endereço, abre no mês do próximo jogo. */
export function lerCalendario() {
  // "semana" não existe mais, mas o link antigo continua abrindo no mês certo
  const partes = /^calendario(?:-(mes|semana|lista))?(?:-(\d{4})-(\d\d)(?:-(\d\d))?)?$/.exec(pagina) || [];
  const [, forma, ano, mes, dia = '01'] = partes;
  const deHoje = hoje();
  const proximo = marcados.find(jogo => jogo.d >= deHoje);
  return {
    forma: forma == 'lista' ? 'lista' : 'mes',
    dia: ano ? `${ano}-${mes}-${dia}` : proximo?.d || deHoje,
  };
}

export const enderecoDoCalendario = (forma, dia, filtrosDoLink = filtros) =>
  endereco(`calendario-${forma}-${dia}`, filtrosDoLink);
