import MedicoForm from '../../components/MedicoForm';
import { alerta } from '../../utils/alerta';
import { irParaLogin, salvarMedico, sessaoExpirou } from '../../services/api';

const CadastroEdicaoMedicoScreen = ({ route, navigation }) => {
  const { medico } = route.params || {};

  // O erro é relançado para o MedicoForm exibir.
  // Timeout, token e 401 são tratados em services/api.js.
  const handleSave = async (dados) => {
    try {
      // Com id => PUT (o servidor substitui o registro inteiro). Sem id => POST.
      const salvo = await salvarMedico(medico ? { ...dados, id: medico.id } : dados);

      // Volta para a lista ao confirmar; sem isso, tocar de novo em
      // "Concluir" criava um médico duplicado.
      alerta(
        'Sucesso!',
        medico ? 'Médico atualizado com sucesso' : 'Médico cadastrado com sucesso',
        [{ text: 'OK', onPress: () => navigation.goBack() }],
      );
      return salvo;
    } catch (e) {
      if (sessaoExpirou(e)) irParaLogin(navigation);
      throw e;
    }
  };

  return <MedicoForm medico={medico} onSave={handleSave} onCancel={navigation.goBack} navigation={navigation} />;
};

export default CadastroEdicaoMedicoScreen;
