// Data da última atualização: no alto da página inicial e, nas outras telas, no rodapé.

import { meta, realizados } from '../nucleo/dados.js';
import { dataCompleta } from '../nucleo/datas.js';
import { $ } from '../nucleo/textos.js';

export function mostrarAtualizacao() {
  if (!meta.atualizado || !realizados.length) return;
  const data = dataCompleta(meta.atualizado);
  const noInicio = $('#atuh');
  if (noInicio) noInicio.textContent = `Atualizado em ${data}`;
  $('#atu').textContent = noInicio ? '' : `Dados atualizados em ${data}.`;
}
