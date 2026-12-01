import { View } from 'react-native';
import { alerta } from '../../utils/alerta';
import MedicoForm from '../../components/MedicoForm';
import { irParaLogin, salvarMedico, sessaoExpirou } from '../../services/api';

const CadastroEdicaoMedicoScreen = ({ route, navigation }) => {
  const { medico } = route.params || {};

  // O erro é relançado para o MedicoForm exibir (mesmo padrão de antes).
  // Timeout, token e 401 são tratados em services/api.js.
  const handleSave = async (novoDadosMedico) => {
    try {
      // Com id => PUT (o servidor substitui o registro inteiro, então o
      // formulário precisa enviar todos os campos). Sem id => POST.
      const payload = medico
        ? { ...novoDadosMedico, id: medico.id }
        : novoDadosMedico;

      const salvo = await salvarMedico(payload);

      // Sem isso o usuário ficava preso no formulário após salvar e, ao
      // tocar de novo em "Concluir", criava um médico duplicado.
      alerta(
        'Sucesso!',
        medico ? 'Médico atualizado com sucesso' : 'Médico cadastrado com sucesso',
        [{ text: 'OK', onPress: () => navigation.goBack() }],
      );

      return salvo;
    } catch (e) {
      if (sessaoExpirou(e)) {
        irParaLogin(navigation);
      }
      throw e;
    }
  };

  const handleCancel = () => {
    navigation.goBack();
  };

  return (
    <View style={{ flex: 1 }}>
      <MedicoForm
        medico={medico}
        onSave={handleSave}
        onCancel={handleCancel}
        navigation={navigation}
      />
    </View>
  );
};

export default CadastroEdicaoMedicoScreen;