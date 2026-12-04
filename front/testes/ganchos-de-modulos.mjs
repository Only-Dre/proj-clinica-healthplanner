// Carregado com `node --import ./testes/ganchos-de-modulos.mjs` (ver npm test).
//
// 1. Troca react-native e expo-* pelos dublês de dubles.mjs: o módulo falso
//    repassa cada chamada para globalThis.__dubles, então o teste pode mudar o
//    comportamento a qualquer momento, mesmo depois do import.
// 2. Aceita imports relativos sem extensão ('./api'), como o Metro aceita.
import { registerHooks } from 'node:module';
import { dubles } from './dubles.mjs';

const PREFIXO = 'dublê:';

const fonteDoDuble = (modulo) => {
  const linhas = [`const D = () => globalThis.__dubles[${JSON.stringify(modulo)}];`];
  for (const [nome, valor] of Object.entries(dubles[modulo])) {
    const acesso = `D()[${JSON.stringify(nome)}]`;
    const exportado =
      typeof valor === 'function'
        ? `(...args) => ${acesso}(...args)`
        : `new Proxy({}, { get: (_, chave) => ${acesso}[chave] })`;
    linhas.push(nome === 'default' ? `export default ${exportado};` : `export const ${nome} = ${exportado};`);
  }
  return linhas.join('\n');
};

registerHooks({
  resolve(especificador, contexto, proximo) {
    if (Object.hasOwn(dubles, especificador)) {
      return { url: PREFIXO + especificador, shortCircuit: true };
    }
    try {
      return proximo(especificador, contexto);
    } catch (erro) {
      const relativo = especificador.startsWith('./') || especificador.startsWith('../');
      if (relativo && !/\.[cm]?js$/.test(especificador)) return proximo(`${especificador}.js`, contexto);
      throw erro;
    }
  },
  load(url, contexto, proximo) {
    if (url.startsWith(PREFIXO)) {
      return { format: 'module', source: fonteDoDuble(url.slice(PREFIXO.length)), shortCircuit: true };
    }
    return proximo(url, contexto);
  },
});
