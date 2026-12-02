import { Ionicons } from '@expo/vector-icons';
import { Picker } from '@react-native-picker/picker';
import { useCallback, useMemo, useState } from 'react';
import * as ImagePicker from 'expo-image-picker';
import { Image, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { alerta } from '../utils/alerta';
import { buscarEnderecoPorCep } from '../services/cep';
import { cores, espaco, fonte, raio } from '../theme';
import Botao from './Botao';
import CampoTexto from './CampoTexto';
import { RodapeFormulario, TituloSecao } from './Formulario';

const especialidades = ['Cardiologia', 'Pediatria', 'Dermatologia', 'Ginecologia', 'Neurologia', 'Oftalmologia', 'Clínica Geral'];

const initialMedicoState = {
  nome: '',
  especialidade: especialidades[0],
  crm: '',
  email: '',
  telefone: '',
  logradouro: '',
  numero: '',
  complemento: '',
  cidade: '',
  uf: '',
  cep: '',
};

const MedicoForm = ({ medico, onSave, onCancel, navigation }) => {
  // Inicializa uma vez apenas
  const [formData, setFormData] = useState(() => medico
    ? {
        ...initialMedicoState,
        ...medico,
        logradouro: medico.logradouro || medico.endereco || '',
        fotoUri: medico.fotoUri || null,
      }
    : initialMedicoState);
  const [errors, setErrors] = useState({});
  const [salvando, setSalvando] = useState(false);
  const [buscandoCep, setBuscandoCep] = useState(false);
  const [mensagemCep, setMensagemCep] = useState('');

  const isEditing = useMemo(() => !!medico, [medico?.id]);
  const buttonTitle = isEditing ? 'Concluir Edição' : 'Concluir Cadastro';

  const requiredFields = [
    'nome', 'especialidade', 'crm', 'email', 'telefone', 
    'logradouro', 'numero', 'cidade', 'uf', 'cep'
  ];

  // Função estável para atualizar campo
  const handleChange = useCallback((name, value) => {
    setFormData(prev => ({ ...prev, [name]: value }));
    setErrors(prev => {
      if (prev[name]) {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      }
      return prev;
    });
  }, []);

  const validate = useCallback(() => {
    let valid = true;
    const newErrors = {};

    requiredFields.forEach(field => {
      if (!formData[field] || String(formData[field]).trim() === '') {
        newErrors[field] = 'Campo Obrigatório';
        valid = false;
      }
    });

    setErrors(newErrors);
    return valid;
  }, [formData]);

  const handleCapturePhoto = async () => {
    try {
      const permissao = await ImagePicker.requestCameraPermissionsAsync();
      if (!permissao.granted) {
        alerta(
          'Permissão de câmera necessária',
          permissao.canAskAgain
            ? 'Permita o acesso à câmera para fotografar o perfil do médico. A foto é opcional.'
            : 'O acesso à câmera está bloqueado. Você pode habilitá-lo nos ajustes do aparelho. A foto é opcional.',
          permissao.canAskAgain
            ? [{ text: 'OK' }]
            : [
                { text: 'Agora não', style: 'cancel' },
                { text: 'Abrir ajustes', onPress: () => Linking.openSettings() },
              ],
        );
        return;
      }

      const resultado = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (resultado.canceled) return;

      const fotoUri = resultado.assets?.[0]?.uri;
      if (fotoUri) {
        setFormData((atual) => ({ ...atual, fotoUri }));
      }
    } catch {
      alerta('Erro ao abrir a câmera', 'Não foi possível capturar a foto. Você ainda pode concluir o cadastro sem ela.');
    }
  };

  const handleBuscarCep = async () => {
    setBuscandoCep(true);
    setMensagemCep('');
    try {
      const endereco = await buscarEnderecoPorCep(formData.cep || '');
      setFormData((atual) => ({
        ...atual,
        logradouro: endereco.logradouro || atual.logradouro,
        cidade: endereco.localidade || atual.cidade,
        uf: endereco.uf || atual.uf,
      }));
      setMensagemCep('Endereço preenchido pelo ViaCEP. Confira os dados.');
    } catch (erro) {
      setMensagemCep(erro.message);
    } finally {
      setBuscandoCep(false);
    }
  };

  const handleSubmit = useCallback(async () => {
    if (!validate()) {
      alerta('Erro', 'Por favor, preencha todos os campos obrigatórios.');
      return;
    }

    setSalvando(true);
    try {
      await onSave({
        ...formData,
        endereco: [formData.logradouro, formData.numero].filter(Boolean).join(', '),
      });
    } catch (e) {
      alerta('Não foi possível salvar', e.message);
    } finally {
      setSalvando(false);
    }
  }, [formData, validate, onSave]);
  
  // Liga um CampoTexto ao estado do formulário e ao erro do campo.
  const campo = (name) => ({
    value: formData[name] || '',
    onChangeText: (texto) => handleChange(name, texto),
    erro: errors[name],
  });

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <Pressable
          style={styles.photoPicker}
          onPress={handleCapturePhoto}
          disabled={salvando}
          accessibilityRole="button"
          accessibilityLabel="Adicionar ou alterar foto de perfil"
        >
          <View>
            <Image
              source={formData.fotoUri ? { uri: formData.fotoUri } : require('../../assets/usuario-md.png')}
              style={styles.photo}
            />
            <View style={styles.photoBadge}>
              <Ionicons name="camera" size={18} color={cores.branco} />
            </View>
          </View>
          <Text style={styles.photoAction}>
            {formData.fotoUri ? 'Alterar foto de perfil' : 'Adicionar foto de perfil (opcional)'}
          </Text>
        </Pressable>

        <TituloSecao icone="medkit-outline" titulo="Profissional" />
        <CampoTexto label="Nome Completo" placeholder="Ana Maria da Silva" autoCapitalize="words" {...campo('nome')} />

        <View style={styles.grupo}>
          <Text style={styles.label}>Especialidade</Text>
          <View style={[styles.pickerWrapper, errors.especialidade && styles.pickerErro]}>
            <Picker
              selectedValue={formData.especialidade}
              onValueChange={(valor) => handleChange('especialidade', valor)}
              style={styles.picker}
            >
              {especialidades.map((esp) => (
                <Picker.Item key={esp} label={esp} value={esp} />
              ))}
            </Picker>
          </View>
          {errors.especialidade && <Text style={styles.erro}>{errors.especialidade}</Text>}
        </View>

        <CampoTexto label="CRM" placeholder="12345/MG" autoCapitalize="characters" {...campo('crm')} />

        <TituloSecao icone="call-outline" titulo="Contatos" />
        <CampoTexto
          label="Email"
          placeholder="email@exemplo.com"
          keyboardType="email-address"
          autoCapitalize="none"
          {...campo('email')}
        />
        <CampoTexto
          label="Telefone Celular"
          placeholder="(31) 99999-9999"
          keyboardType="phone-pad"
          {...campo('telefone')}
        />

        <TituloSecao icone="business-outline" titulo="Endereço Profissional" />
        <View style={styles.row}>
          <CampoTexto
            label="CEP"
            placeholder="30123-456"
            keyboardType="numeric"
            maxLength={9}
            style={styles.col}
            {...campo('cep')}
          />
          <Botao
            titulo="Buscar CEP"
            icone="search"
            variante="secundario"
            onPress={handleBuscarCep}
            carregando={buscandoCep}
            disabled={salvando}
            style={styles.cepBotao}
          />
        </View>
        {!!mensagemCep && <Text style={styles.cepFeedback}>{mensagemCep}</Text>}

        <CampoTexto label="Logradouro" placeholder="Rua das Flores" {...campo('logradouro')} />
        <View style={styles.row}>
          <CampoTexto label="Número" placeholder="Nº" keyboardType="numeric" style={styles.col} {...campo('numero')} />
          <CampoTexto label="Complemento" placeholder="Apto/Sala" style={styles.col} {...campo('complemento')} />
        </View>
        <View style={styles.row}>
          <CampoTexto label="Cidade" placeholder="Belo Horizonte" style={styles.col3} {...campo('cidade')} />
          <CampoTexto
            label="UF"
            placeholder="MG"
            maxLength={2}
            autoCapitalize="characters"
            style={styles.col}
            {...campo('uf')}
          />
        </View>
      </ScrollView>

      <RodapeFormulario
        tituloSalvar={buttonTitle}
        onSalvar={handleSubmit}
        onCancelar={onCancel || (() => navigation.goBack())}
        salvando={salvando}
        desabilitado={buscandoCep}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: cores.fundo },
  scrollContent: { padding: espaco.lg, paddingBottom: espaco.xl },
  photoPicker: { alignItems: 'center', marginBottom: espaco.sm },
  photo: { width: 120, height: 120, borderRadius: 60, backgroundColor: cores.primariaClara },
  photoBadge: {
    position: 'absolute',
    right: 4,
    bottom: 4,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: cores.primaria,
    borderWidth: 2,
    borderColor: cores.branco,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoAction: { color: cores.primaria, fontSize: fonte.normal, fontWeight: '600', marginTop: espaco.sm },
  grupo: { marginBottom: espaco.md },
  label: { fontSize: fonte.pequena, fontWeight: '600', color: cores.texto, marginBottom: espaco.xs + 2 },
  pickerWrapper: {
    borderWidth: 1.5,
    borderColor: cores.borda,
    borderRadius: raio.md,
    backgroundColor: cores.superficie,
    minHeight: 48,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  pickerErro: { borderColor: cores.perigo },
  picker: { minHeight: 46, width: '100%', borderWidth: 0, backgroundColor: 'transparent', color: cores.texto },
  erro: { fontSize: 12, color: cores.perigo, marginTop: espaco.xs },
  row: { flexDirection: 'row', gap: espaco.md, alignItems: 'flex-start' },
  col: { flex: 1 },
  col3: { flex: 3 },
  cepBotao: { flex: 1, marginTop: 22 },
  cepFeedback: { color: cores.textoSuave, fontSize: fonte.pequena, marginBottom: espaco.md },
});

export default MedicoForm;
