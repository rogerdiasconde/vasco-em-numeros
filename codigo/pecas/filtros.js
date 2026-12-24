import { ORDEM_DAS_FASES } from '../calculos/campanha.js';
import { CAMPEONATOS, jogos, marcados, realizados } from '../nucleo/dados.js';
import { atende, filtros, NOME_DO_FILTRO, pagina, rotulo, valorDe } from '../nucleo/endereco.js';
import { esc } from '../nucleo/textos.js';

const NOME_NO_BOTAO = {
  n: 'Técnico',
  t: 'Temporada',
  c: 'Campeonato',
  a: 'Adversário',
  m: 'Mando',
  s: 'Resultado',
  u: 'Estado ou país',
};
const opcoesDoFiltro = k => {
  if (k == 'd') return [];
  if (k == 'g') return [['Gols pró'], ['Gols contra']];
  const f = { ...filtros };
  delete f[k];
  const m = new Map();
  (pagina == 'futuros'
    ? marcados
    : pagina == 'jogos' || pagina == 'recordes' || filtros.s || filtros.g
      ? realizados
      : jogos
  ).forEach(j => {
    if (atende(j, f)) {
      const v = valorDe(j, k);
      if (v) m.set(v, (m.get(v) || 0) + 1);
    }
  });
  const r = v => {
    const n = parseInt(v);
    return /rodada/.test(v) ? n + (/Rio/.test(v) ? 100 : 0) : 900 - ORDEM_DAS_FASES.indexOf(v);
  };
  return [...m].sort(([a], [b]) =>
    k == 't'
      ? b - a
      : k == 'c'
        ? CAMPEONATOS.indexOf(a) - CAMPEONATOS.indexOf(b)
        : k == 's'
          ? 'VED'.indexOf(a) - 'VED'.indexOf(b)
          : k == 'f'
            ? r(a) - r(b) || a.localeCompare(b, 'pt')
            : rotulo(k, a).localeCompare(rotulo(k, b), 'pt'),
  );
};
const botaoDeFiltro = k => {
  const v = filtros[k],
    o = opcoesDoFiltro(k),
    t = v ? rotulo(k, v) : NOME_NO_BOTAO[k],
    tr = o.length > 1 || (!v && o.length);
  if (!v && !tr) return '';
  return `<span class="ch ${v ? 'on' : ''}"><span class="cs">${`<span class="cl">${esc(t)}${tr ? '<i></i>' : ''}</span>`}${tr ? `<select data-ch="${k}" aria-label="${v ? 'Trocar' : 'Filtrar por'} ${NOME_DO_FILTRO[k]}"${v ? ` title="Trocar ${NOME_DO_FILTRO[k]}"` : ''}>${v ? '' : `<option value="">${t}</option>`}${o.map(([x, n]) => `<option value="${esc(x)}" ${x == v ? 'selected' : ''}>${esc(rotulo(k, x))}${n ? ` (${n})` : ''}</option>`).join('')}</select>` : ''}</span>${v ? `<button data-rm="${k}" aria-label="Remover filtro ${esc(t)}" title="Tirar este filtro">×</button>` : ''}</span>`;
};
export const barraDeFiltros = x => {
  const K = Object.keys(filtros).filter(k => k != 'u' || pagina != 'adversarios'),
    A = x ? ['t', 'c', 'a', 'm', ...(x == 'r' ? ['n'] : ['s'])].filter(k => !filtros[k]) : [],
    h = [...K, ...A].map(botaoDeFiltro).join('');
  return h
    ? `<div class="chips">${h}${K.length > 1 ? '<button class="x" data-rm="*">Limpar tudo</button>' : ''}</div>`
    : '';
};
