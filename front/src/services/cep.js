import { getJsonExterno } from './httpExterno';

// ViaCEP (HTTPS): preenche o endereço do médico pelo CEP.
export const buscarEnderecoPorCep = async (cep) => {
  const cepLimpo = cep.replace(/\D/g, '');
  if (cepLimpo.length !== 8) {
    throw new Error('Informe um CEP válido com 8 números.');
  }

  const endereco = await getJsonExterno(`https://viacep.com.br/ws/${cepLimpo}/json/`, {
    servico: 'O serviço de CEP',
  });
  if (endereco.erro) {
    throw new Error('CEP não encontrado.');
  }

  return endereco;
};
