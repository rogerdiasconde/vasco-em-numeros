// Ajudas para texto e para achar elementos na tela.

export const $ = seletor => document.querySelector(seletor);

/** Protege o texto antes de ir para a tela. Usar sempre com texto digitado, vindo do endereço ou dos dados. */
export const esc = texto => String(texto).replace(/[&<>"']/g, letra => '&#' + letra.charCodeAt(0) + ';');

const semAcento = texto => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** Texto para endereço e para classe de cor: "São Paulo" vira "sao-paulo". */
export const slug = texto =>
  semAcento(String(texto))
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** Texto para comparar na busca. "th" vira "t", para "atletico" achar "Athletico". */
export const simplificar = texto =>
  semAcento(texto)
    .toLowerCase()
    .replace(/th/g, 't')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

export const plural = (numero, um, varios) => numero + ' ' + (numero == 1 ? um : varios);

/** ['a', 'b', 'c'] vira "a, b e c". */
export const juntarComE = itens => (itens.length < 2 ? itens[0] : itens.slice(0, -1).join(', ') + ' e ' + itens.at(-1));

export const porcento = (parte, total) => Math.round((parte / total) * 100) + '%';
