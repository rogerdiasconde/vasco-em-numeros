// Aviso no lugar de uma conta que ficaria errada, porque um arquivo não carregou.

/** Recarrega a página. O endereço guarda a tela e os filtros. */
export const TENTAR_DE_NOVO = '<button class="go" id="rec">Tentar de novo</button>';

/** "os gols" vira "Não consegui carregar os gols.", com o botão. */
export const avisoDeFalta = oQue => `<div><p>Não consegui carregar ${oQue}.</p>${TENTAR_DE_NOVO}</div>`;
