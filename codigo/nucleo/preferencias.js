export const lerPreferencia = (nome, padrao = false) => {
  try {
    const v = localStorage.getItem(nome);
    return padrao ? v != '0' : v == '1';
  } catch (e) {
    return padrao;
  }
};
export const guardarPreferencia = (nome, ligado) => {
  try {
    localStorage.setItem(nome, ligado ? 1 : 0);
  } catch (e) {}
};
