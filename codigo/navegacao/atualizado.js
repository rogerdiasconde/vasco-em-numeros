import { meta, realizados } from '../nucleo/dados.js';
import { dataCompleta } from '../nucleo/datas.js';
import { $ } from '../nucleo/textos.js';

export const mostrarAtualizacao = () => {
  if (!meta.atualizado || !realizados.length) return;
  const h = $('#atuh');
  $('#atu').textContent = h ? '' : `Dados atualizados em ${dataCompleta(meta.atualizado)}.`;
  if (h) h.textContent = `Atualizado em ${dataCompleta(meta.atualizado)}`;
};
