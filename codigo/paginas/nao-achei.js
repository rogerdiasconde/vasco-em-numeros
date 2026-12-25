// Endereço que não leva a lugar nenhum: diz isso e oferece a busca, em vez de abrir outra tela sem explicar.

export const paginaNaoAchei = oQue =>
  [
    `<div><h1>${oQue}</h1><p class="mut">O endereço pode estar errado ou incompleto.</p></div>`,
    '<div class="ctl nac"><button class="go" id="buscar">Buscar</button><a class="go" href="#inicio">Ir para o início</a></div>',
  ].join('');
