import { useCallback, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { alerta } from '../utils/alerta';
import { cores, espaco } from '../theme';
import CampoTexto from './CampoTexto';
import FotoPerfil from './FotoPerfil';
import { RodapeFormulario, TituloSecao } from './Formulario';

const initialPacienteState = {
  nome: '',
  cpf: '',
  dataNascimento: '',
  telefone: '',
  email: '',
};

const requiredFields = ['nome', 'cpf', 'dataNascimento', 'telefone', 'email'];

const PacienteForm = ({ paciente, onSave, onCancel, navigation }) => {
  // Inicializa uma vez apenas
  const [formData, setFormData] = useState(() =>
    paciente ? { ...initialPacienteState, ...paciente } : initialPacienteState,
  );
  const [errors, setErrors] = useState({});
  const [salvando, setSalvando] = useState(false);

  const isEditing = useMemo(() => !!paciente, [paciente?.id]);
  const buttonTitle = isEditing ? 'Concluir Edição' : 'Concluir Cadastro';

  const handleChange = useCallback((name, value) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => {
      if (!prev[name]) return prev;
      const newErrors = { ...prev };
      delete newErrors[name];
      return newErrors;
    });
  }, []);

  const validate = () => {
    const newErrors = {};
    requiredFields.forEach((field) => {
      if (!formData[field] || String(formData[field]).trim() === '') {
        newErrors[field] = 'Campo Obrigatório';
      }
    });
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) {
      alerta('Erro', 'Por favor, preencha todos os campos obrigatórios.');
      return;
    }

    setSalvando(true);
    try {
      await onSave(formData);
    } catch (e) {
      alerta('Não foi possível salvar', e.message);
    } finally {
      setSalvando(false);
    }
  };

  const campo = (name) => ({
    value: formData[name] || '',
    onChangeText: (texto) => handleChange(name, texto),
    erro: errors[name],
  });

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.conteudo} keyboardShouldPersistTaps="handled">
        <FotoPerfil
          fotoUri={formData.fotoUri}
          onChange={(fotoUri) => handleChange('fotoUri', fotoUri)}
          disabled={salvando}
          quem="do paciente"
        />

        <TituloSecao icone="person-outline" titulo="Informações Pessoais" />
        <CampoTexto label="Nome Completo" placeholder="Lucas Pereira Silva" autoCapitalize="words" {...campo('nome')} />
        <CampoTexto label="CPF" placeholder="000.000.000-00" keyboardType="numeric" {...campo('cpf')} />
        <CampoTexto
          label="Data de Nascimento"
          placeholder="AAAA-MM-DD"
          keyboardType="numbers-and-punctuation"
          {...campo('dataNascimento')}
        />

        <TituloSecao icone="call-outline" titulo="Contatos" />
        <CampoTexto
          label="Telefone Celular"
          placeholder="(31) 99999-9999"
          keyboardType="phone-pad"
          {...campo('telefone')}
        />
        <CampoTexto
          label="Email"
          placeholder="email@exemplo.com"
          keyboardType="email-address"
          autoCapitalize="none"
          {...campo('email')}
        />
      </ScrollView>

      <RodapeFormulario
        tituloSalvar={buttonTitle}
        onSalvar={handleSubmit}
        onCancelar={onCancel || (() => navigation.goBack())}
        salvando={salvando}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: cores.fundo },
  conteudo: { padding: espaco.lg, paddingBottom: espaco.xl },
});

export default PacienteForm;
