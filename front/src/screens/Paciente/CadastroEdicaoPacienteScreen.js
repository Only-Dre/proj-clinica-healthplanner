import PacienteForm from '../../components/PacienteForm';
import { alerta } from '../../utils/alerta';
import { irParaLogin, salvarPaciente, sessaoExpirou } from '../../services/api';

const CadastroEdicaoPacienteScreen = ({ route, navigation }) => {
  const { paciente } = route.params || {};

  // O PacienteForm exibe o alerta de erro; aqui só relançamos
  // (antes o erro aparecia em dois alertas seguidos).
  const handleSave = async (dados) => {
    try {
      // Com id => PUT (o servidor substitui o registro inteiro). Sem id => POST.
      const salvo = await salvarPaciente(paciente ? { ...dados, id: paciente.id } : dados);
      alerta(
        'Sucesso!',
        paciente ? 'Paciente atualizado com sucesso' : 'Paciente cadastrado com sucesso',
        [{ text: 'OK', onPress: () => navigation.goBack() }],
      );
      return salvo;
    } catch (e) {
      if (sessaoExpirou(e)) irParaLogin(navigation);
      throw e;
    }
  };

  return <PacienteForm paciente={paciente} onSave={handleSave} onCancel={navigation.goBack} navigation={navigation} />;
};

export default CadastroEdicaoPacienteScreen;
