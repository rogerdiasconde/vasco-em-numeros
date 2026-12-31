// O que acontece com a lista depois de aparecer: ordenar, buscar, mostrar mais e somar.

import { aproveitamento } from '../calculos/retrospecto.js';
import { ESTADOS, lugarDe, nomesDeBusca } from '../nucleo/dados.js';
import { endereco, filtros, LISTAS, pagina, tela } from '../nucleo/endereco.js';
import { $, esc, plural, simplificar } from '../nucleo/textos.js';
import { filtrarJogadores, temBuscaDeJogadores } from './busca-de-jogadores.js';
import { descreverLinha } from './leitor-de-tela.js';
import { ordemDaLista } from './listas.js';

const CABEM_SEM_CORTAR = 60;
const MOSTRADAS_NO_CORTE = 40;

const linhasDaLista = () => [...document.querySelectorAll('#m .full .gr:not(.h)')];
const textoBuscado = () => $('#bs')?.value;
const nomeNaLinha = linha => linha.querySelector('.k');

export function ordenarLista() {
  const lista = $('#m .full');
  if (!lista) return;
  const ordem = ordemDaLista(lista.querySelector('.so')?.dataset.sk);
  if (ordem) {
    const { coluna, sentido } = ordem;
    const texto = linha => linha.children[0].textContent;
    const numero = (linha, i) => parseFloat(linha.children[i].textContent.replace(',', '.')) || 0;
    const porNome = (a, b) => texto(a).localeCompare(texto(b), 'pt') * sentido;
    // com valores iguais, quem tem mais jogos vem antes
    const porNumero = (a, b) => (numero(a, coluna) - numero(b, coluna)) * sentido || numero(b, 1) - numero(a, 1);
    const linhas = linhasDaLista().sort(coluna ? porNumero : porNome);
    linhas[0]?.parentNode.append(...linhas);
  }
  limitarLista();
}

/** Lista muito comprida mostra só o começo, até a pessoa pedir tudo ou buscar. */
export function limitarLista() {
  const linhas = linhasDaLista();
  const buscando = !!textoBuscado();
  const cortar = linhas.length > CABEM_SEM_CORTAR && !tela.listaInteira && !buscando;
  if (!buscando) linhas.forEach((linha, i) => (linha.hidden = cortar && i >= MOSTRADAS_NO_CORTE));
  const mostrarTodos = $('#td');
  if (mostrarTodos) mostrarTodos.hidden = !cortar;
  somarLista();
}

/** Total do que está na lista: acompanha o estado escolhido e a busca. */
function somarLista() {
  const total = $('#m .full .tot');
  if (!total) return;
  const buscando = textoBuscado();
  const linhas = linhasDaLista().filter(linha => !buscando || !linha.hidden);
  const [J, V, E, D] = [1, 2, 3, 4].map(i => linhas.reduce((soma, linha) => soma + +linha.children[i].textContent, 0));
  const numero = (valor, filtro) =>
    valor && !buscando
      ? `<a class="n" href="${endereco('jogos', { ...filtros, ...filtro })}">${valor}</a>`
      : `<span>${valor}</span>`;
  const titulo = buscando || !filtros.u ? 'Total' : `<a class="n" href="${endereco('', filtros)}">Total</a>`;
  total.innerHTML = [
    `<span class="tl">${titulo} <small>${plural(linhas.length, 'time', 'times')}</small></span>`,
    numero(J) + numero(V, { s: 'V' }) + numero(E, { s: 'E' }) + numero(D, { s: 'D' }),
    `<span>${aproveitamento({ J, V, E })}</span>`,
  ].join('');
  descreverLinha(total);
  total.hidden = !linhas.length;
  total.parentNode.append(total);
}

// ---- busca dentro da lista

const temPalavraComecandoCom = (texto, busca) => (' ' + simplificar(texto)).includes(' ' + busca);

/** O lugar do time também serve: a sigla do estado inteira ou o começo do nome do país. */
function lugarCombina(time, busca) {
  const lugar = lugarDe(time);
  if (simplificar(lugar) == busca) return true;
  return busca.length > 2 && !ESTADOS[lugar] && simplificar(lugar).startsWith(busca);
}

function nomeCombina(link, busca) {
  const nome = link.title;
  const visivel = (link.querySelector('.nmo') || link).textContent;
  return (
    temPalavraComecandoCom(nome, busca) ||
    simplificar(visivel).includes(busca) ||
    (LISTAS[pagina] == 'a' && busca && lugarCombina(nome, busca))
  );
}

/** Nome antigo ou apelido que explica por que a linha apareceu. */
function outroNome(link, busca) {
  const nome = link.title;
  if (busca.length < 3 || simplificar(nome).includes(busca)) return undefined;
  const outros = nomesDeBusca[LISTAS[pagina]]?.[nome] || [];
  return outros.find(outro => temPalavraComecandoCom(outro.nome, busca));
}

export function filtrarLista() {
  const campo = $('#bs');
  if (!campo) return;
  if (temBuscaDeJogadores()) filtrarJogadores();
  else filtrarNomes(campo);
  // o botão Voltar traz a busca de volta
  try {
    history.replaceState({ ...history.state, q: campo.value }, '');
  } catch (e) {}
}

function filtrarNomes(campo) {
  const busca = simplificar(campo.value);
  const linhas = linhasDaLista();
  const avisos = [];
  for (const linha of linhas) {
    const link = nomeNaLinha(linha);
    const outro = outroNome(link, busca);
    linha.hidden = !outro && !nomeCombina(link, busca);
    if (outro) {
      const relacao = outro.antigo ? 'é o nome antigo de' : 'é outro nome de';
      avisos.push(`<b>${esc(outro.nome)}</b> ${relacao} <b>${esc(link.title)}</b>.`);
    }
  }
  const achados = linhas.filter(linha => !linha.hidden).length;
  let contagem = linhas.length + ' no total';
  if (busca) contagem = achados ? plural(achados, 'encontrado', 'encontrados') : 'Nenhum encontrado. Confira o nome.';
  $('#bn').innerHTML = contagem;
  limitarLista();
  $('#ba').innerHTML = avisos.slice(0, 4).join('<br>');
}

/** Lista que abre embaixo do campo de busca, na página de adversários. */
export function abrirSugestoes(abrir) {
  const caixa = $('#bl');
  const campo = $('#bs');
  if (!caixa) return;
  const celular = innerWidth < 701;
  if (abrir) {
    const linhas = linhasDaLista().filter(linha => !campo.value || !linha.hidden);
    caixa.innerHTML = linhas
      .sort((a, b) => nomeNaLinha(a).title.localeCompare(nomeNaLinha(b).title, 'pt'))
      .map(linha => {
        const link = nomeNaLinha(linha);
        const quantos = linha.children[1].textContent.trim();
        return [
          `<a role="option" aria-selected="false" tabindex="-1" href="${link.getAttribute('href')}">`,
          `<span>${esc(link.title)}</span><em>${plural(quantos, 'jogo', 'jogos')}</em></a>`,
        ].join('');
      })
      .join('');
    caixa.style.left = campo.offsetLeft + 'px';
    caixa.style.width = (celular ? campo.parentElement.clientWidth : campo.offsetWidth) + 'px';
    caixa.scrollTop = 0;
    abrir = linhas.length > 0;
  }
  caixa.hidden = !abrir;
  campo.setAttribute('aria-expanded', String(abrir));
  if (abrir && celular) campo.scrollIntoView({ block: 'start', behavior: 'instant' });
}
