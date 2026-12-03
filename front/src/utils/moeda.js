// Valores em reais (sem React, para testar com node --test).
// A API manda e recebe número (ex.: 250.5); a tela mostra "R$ 250,50".

export const formatarMoeda = (valor) => {
  if (valor === null || valor === undefined || valor === '') return 'Valor não definido';
  const [inteiro, centavos] = Number(valor).toFixed(2).split('.');
  return `R$ ${inteiro.replace(/\B(?=(\d{3})+(?!\d))/g, '.')},${centavos}`;
};

// Lê o que o usuário digitou ("250", "250,5", "1.250,00", "R$ 90") e devolve
// o número, ou null se não for um valor válido maior que zero.
export const lerValor = (texto) => {
  const limpo = String(texto || '')
    .replace(/R\$\s?/i, '')
    .trim()
    .replace(/\.(?=\d{3}(\D|$))/g, '')
    .replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(limpo)) return null;
  const valor = Number(limpo);
  return valor > 0 ? valor : null;
};
