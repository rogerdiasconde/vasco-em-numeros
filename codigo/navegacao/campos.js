// O que cada campo de escolha faz.

import { desenhar, manterFiltrosNoLugar, redesenhar } from './tela.js';
import { endereco, filtros, pagina, semFiltros, tela } from '../nucleo/endereco.js';
import { $ } from '../nucleo/textos.js';
import { enderecoDoCalendario, lerCalendario } from '../paginas/calendario-endereco.js';
import { ehCampoDaComparacao, escolherComparacao } from '../paginas/comparar-temporadas.js';
import { escolherRodada, guardarRodadaNoEndereco, trocarTemporada } from '../paginas/rodadas-escolhas.js';

/** Filtros atuais com um trocado. Valor vazio tira o filtro. */
const comEscolha = (filtro, valor) => (valor ? { ...filtros, [filtro]: valor } : semFiltros(filtros, filtro));

function mudarMes() {
  const dia = `${$('#ca').value}-${$('#cm').value.padStart(2, '0')}-01`;
  location.hash = enderecoDoCalendario(lerCalendario().forma, dia);
}

const POR_ID = {
  // adversários: estado ou país
  su: lugar => (location.hash = endereco('adversarios', comEscolha('u', lugar))),
  cm: mudarMes,
  ca: mudarMes,
  rsel(numero) {
    escolherRodada(+numero);
    guardarRodadaNoEndereco();
    desenhar();
    $('#rsel').focus();
  },
  tmais(temporada) {
    if (!temporada) return;
    trocarTemporada('', temporada);
    // com seis temporadas, o campo de adicionar some
    redesenhar();
    ($('#tmais') || $(`[data-tt="${temporada}"]`))?.focus({ preventScroll: true });
  },
  cmp(comparado) {
    tela.comparado = comparado;
    desenhar();
    $('#cmp').focus();
  },
};

document.addEventListener('change', ({ target: campo }) => {
  const { value: valor } = campo;
  const { f: filtroDoCalendario, ch: filtro, tt: temporada } = campo.dataset;
  if (Object.hasOwn(POR_ID, campo.id)) POR_ID[campo.id](valor);
  else if (ehCampoDaComparacao(campo.id)) {
    escolherComparacao(campo.id, valor);
    redesenhar('#' + campo.id);
  } else if (filtroDoCalendario) {
    const { forma, dia } = lerCalendario();
    location.hash = enderecoDoCalendario(forma, dia, comEscolha(filtroDoCalendario, valor));
  } else if (filtro && valor) {
    manterFiltrosNoLugar(true);
    location.hash = endereco(pagina, comEscolha(filtro, valor));
  } else if (temporada) {
    trocarTemporada(temporada, valor);
    redesenhar(`[data-tt="${valor}"]`);
  }
});
