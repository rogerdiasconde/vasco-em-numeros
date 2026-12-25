// Página Sobre: o que o site é hoje, de onde vêm os dados, o que falta e o que se pretende incluir.
// Só texto. Cada frase precisa estar de acordo com docs/dados.md, docs/regras-do-produto.md e fontes/README.md.

const fora = (endereco, texto) => `<a href="${endereco}">${texto}</a>`;

const FONTES = [
  [
    '<a href="#jogos">Jogos</a>',
    'Planilha própria, com placar, mando e estádio conferidos em outras fontes, como súmulas da CBF, ESPN, RSSSF e jornais.',
  ],
  [
    '<a href="#jogadores">Gols</a>, <a href="#penaltis">pênaltis</a> e <a href="#jogadores-cartoes">cartões</a>',
    'Súmulas oficiais, banco de jogos da CBF, ESPN e imprensa.',
  ],
  [
    '<a href="#rodadas">Classificação</a>',
    `${fora('https://github.com/adaoduque/Brasileirao_Dataset', 'Brasileirao_Dataset')}, de Adão Duque.`,
  ],
  ['<a href="#calendario">Calendário</a>', 'Datas da CBF, da Conmebol e da FIFA.'],
];

const LIMITES = [
  ['Período', 'Só jogos oficiais do time principal desde 2006. Recordes e tabus também contam daí.'],
  ['Escalações', 'O site não sabe quem jogou. Por isso, não mostra jogos disputados, assistências nem média de gols por jogador.'],
  ['Cartões', 'Só os do Vasco. Um cartão sem confirmação fica de fora, então pode faltar algum.'],
  ['Gols de falta', 'Podem ser mais do que o site mostra, principalmente nos jogos antigos.'],
  ['Pênaltis perdidos', 'Em jogo antigo, pode faltar algum.'],
  ['Resultados', 'Entram depois do jogo, não ao vivo.'],
];

const PLANOS = [
  ['História completa', 'Todos os jogos do Vasco, também os de antes de 2006.'],
  ['Elenco', 'Os jogadores de cada temporada.'],
  ['Substituições', 'Quem entrou e quem saiu em cada jogo.'],
  ['Renda', 'A renda dos jogos.'],
];

const bloco = (titulo, itens, depois = '') =>
  [
    `<section class="card"><h2>${titulo}</h2><dl class="sob">`,
    ...itens.map(([nome, texto]) => `<div><dt>${nome}</dt><dd>${texto}</dd></div>`),
    `</dl>${depois}</section>`,
  ].join('');

const RELATAR = fora('https://github.com/rogerdiasconde/vasco-em-numeros/issues/new', 'Avise pelo GitHub');

export const paginaSobre = () =>
  [
    '<div><h1>Sobre o projeto</h1><p class="hc"><b>Este site ainda é um protótipo.</b> A base de dados está em expansão.</p></div>',
    bloco('De onde vêm os dados', FONTES),
    bloco('O que ainda falta', LIMITES, `<p class="hc">Achou um erro? ${RELATAR}, com o jogo e a fonte certa.</p>`),
    bloco('Planos, ainda sem data', PLANOS),
  ].join('');
