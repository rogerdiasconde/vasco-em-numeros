export const $ = s => document.querySelector(s);
export const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
export const slug = s =>
  String(s)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
export const plural = (n, a, b) => n + ' ' + (n == 1 ? a : b);
export const simplificar = t =>
  t
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/th/g, 't')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
export const juntarComE = a => (a.length < 2 ? a[0] : a.slice(0, -1).join(', ') + ' e ' + a.at(-1));
export const porcento = (a, b) => Math.round((a / b) * 100) + '%';
