import { estadiosJuntos, ESTADOS, jogos, nomeAntigo, nomePorEndereco } from './dados.js';
import { dataCompleta, diaDaSemana } from './datas.js';
import { slug } from './textos.js';

export const NOME_DA_LISTA = { a: 'Adversários', c: 'Competições', n: 'Técnicos', e: 'Estádios', t: 'Temporadas' };
export const NOME_DO_FILTRO = {
  a: 'adversário',
  c: 'competição',
  n: 'técnico',
  e: 'estádio',
  t: 'temporada',
  m: 'mando',
  s: 'resultado',
  f: 'rodada ou fase',
  g: 'gols',
  d: 'dia',
  u: 'estado ou país',
};
export const LISTAS = { adversarios: 'a', competicoes: 'c', tecnicos: 'n', estadios: 'e', temporadas: 't' };
export const RESULTADOS = { V: 'Vitórias', E: 'Empates', D: 'Derrotas' };
export let filtros = {};
export let pagina = '';
export const TELA_NOVA = { mostrados: 20, listaInteira: false, comparado: '' };
export const tela = { ...TELA_NOVA };
export const valorDe = (j, k) => (k == 's' ? j.s : k == 'f' ? j.rd : j[k]);
export const rotulo = (k, v) =>
  k == 'm'
    ? v == 'Casa'
      ? 'Em casa'
      : 'Fora'
    : k == 's'
      ? RESULTADOS[v]
      : k == 'g'
        ? v == 'Gols pró'
          ? 'Gols feitos'
          : 'Gols sofridos'
        : k == 'd'
          ? diaDaSemana(v) + ', ' + dataCompleta(v)
          : k == 'u'
            ? ESTADOS[v] || v
            : v;
export const endereco = (p, f) =>
  '#' + [p, ...Object.entries(f).map(([k, v]) => k + '-' + slug(v))].filter(Boolean).join('--');
export const comFiltro = (k, v) => endereco('', { ...filtros, [k]: v });
export const atende = (j, f) =>
  Object.entries(f).every(([k, v]) =>
    k == 'g'
      ? (v == 'Gols pró' ? j.gp : j.gc) > 0
      : k == 'e' && estadiosJuntos[v]
        ? estadiosJuntos[v].includes(j.e)
        : valorDe(j, k) == v,
  );
const codigoNoEndereco = h => /-(\d{8}-\d+)$/.exec(h || '')?.[1];
export const jogoDoEndereco = h => {
  const c = codigoNoEndereco(h);
  return c && jogos.find(j => j.id == 'CRVG-' + c);
};
export const enderecoDoJogo = j =>
  'jogo-' + slug(j.m == 'Casa' ? 'Vasco x ' + j.a : j.a + ' x Vasco') + '-' + j.id.slice(5);
// link do formato antigo (jogo-2025-71): a lista de links-antigos.json diz qual é o jogo
let linksAntigos = null;
export const ehLinkAntigo = h => /^jogo-\d{4}-\d+$/.test(h) && (!linksAntigos || linksAntigos[h.slice(5)]);
function carregarLinksAntigos(go) {
  const h = pagina;
  fetch('links-antigos.json')
    .then(r => r.json())
    .then(x => {
      linksAntigos = x;
      if (location.hash == '#' + h) go();
    })
    .catch(() => {
      linksAntigos = {};
      go();
    });
}
export function lerEndereco(aoChegar) {
  const ps = location.hash.slice(1).split('--');
  filtros = {};
  pagina = '';
  ps.forEach(p => {
    const m = /^([acnetmsfgdu])-(.+)$/.exec(p);
    const nv =
      m &&
      (nomePorEndereco[m[1]]?.[m[2]] ||
        nomeAntigo[m[1]]?.[m[2]] ||
        (m[1] == 'e' && Object.keys(estadiosJuntos).find(x => slug(x) == m[2])));
    if (nv) filtros[m[1]] = nv;
    else pagina = pagina || p;
  });
  if (ehLinkAntigo(pagina) && !linksAntigos) carregarLinksAntigos(aoChegar);
  else {
    const j =
      linksAntigos && ehLinkAntigo(pagina)
        ? jogos.find(j => j.id == linksAntigos[pagina.slice(5)])
        : pagina.startsWith('jogo-') && jogoDoEndereco(pagina);
    if (j && pagina != enderecoDoJogo(j)) {
      pagina = enderecoDoJogo(j);
      try {
        history.replaceState(history.state, '', '#' + pagina);
      } catch (e) {}
    }
  }
  if (!pagina && !Object.keys(filtros).length) pagina = 'inicio';
}
