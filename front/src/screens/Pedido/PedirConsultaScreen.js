// O paciente pede uma consulta: médico, dia e horário livre dentro do
// atendimento. O pedido fica pendente até a recepção aceitar ou recusar.
import { Picker } from '@react-native-picker/picker';
import { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import CampoTexto from '../../components/CampoTexto';
import { AvisoErro, Carregando } from '../../components/Estados';
import { RodapeFormulario, TituloSecao } from '../../components/Formulario';
import SeletorAtendimento from '../../components/SeletorAtendimento';
import { alerta } from '../../utils/alerta';
import { irParaLogin, listarMedicos, sessaoExpirou } from '../../services/api';
import { horariosOcupados, listarHorarios, pedirConsulta } from '../../services/consultas';
import { cores, espaco, fonte, raio } from '../../theme';
import { formatarData } from '../../utils/datas';
import { formatarMoeda } from '../../utils/moeda';

const PedirConsultaScreen = ({ navigation }) => {
  const [medicos, setMedicos] = useState([]);
  const [horarios, setHorarios] = useState([]);
  const [medicoId, setMedicoId] = useState('');
  const [escolha, setEscolha] = useState({ data: '', hora: '' });
  const [observacao, setObservacao] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    Promise.all([listarMedicos(), listarHorarios()])
      .then(([listaMedicos, listaHorarios]) => {
        setMedicos(listaMedicos);
        setHorarios(listaHorarios);
        // Começa por um médico que tenha horário de atendimento
        const comAtendimento = listaMedicos.find((m) => listaHorarios.some((h) => h.medicoId === m.id));
        setMedicoId(String((comAtendimento || listaMedicos[0])?.id || ''));
      })
      .catch((e) => {
        if (sessaoExpirou(e)) {
          irParaLogin(navigation);
          return;
        }
        setErro(e.message);
      })
      .finally(() => setCarregando(false));
  }, [navigation]);

  const buscarOcupadas = useCallback((data) => horariosOcupados(medicoId, data), [medicoId]);
  const medico = medicos.find((m) => String(m.id) === medicoId);

  const enviar = async () => {
    if (!escolha.hora) {
      setErro('Escolha o dia e o horário.');
      return;
    }
    setErro('');
    setEnviando(true);
    try {
      await pedirConsulta({
        medicoId: Number(medicoId),
        data: escolha.data,
        hora: escolha.hora,
        observacao: observacao.trim() || null,
      });
      alerta(
        'Pedido enviado',
        `Você pediu ${formatarData(escolha.data)} às ${escolha.hora} com ${medico?.nome}. ` +
          'A recepção vai confirmar; acompanhe em Minhas consultas.',
        [{ text: 'OK', onPress: () => navigation.goBack() }],
      );
    } catch (e) {
      if (sessaoExpirou(e)) {
        irParaLogin(navigation);
        return;
      }
      setErro(e.message);
    } finally {
      setEnviando(false);
    }
  };

  if (carregando) return <Carregando texto="Carregando médicos..." />;

  return (
    <SafeAreaView style={styles.tela} edges={['left', 'right']}>
      <ScrollView contentContainerStyle={styles.conteudo} keyboardShouldPersistTaps="handled">
        {!!erro && <AvisoErro texto={erro} />}

        <TituloSecao icone="medkit-outline" titulo="Médico(a)" />
        <View style={styles.picker}>
          <Picker selectedValue={medicoId} onValueChange={setMedicoId} style={styles.pickerInterno}>
            {medicos.map((m) => (
              <Picker.Item key={m.id} label={`${m.nome} · ${m.especialidade}`} value={String(m.id)} />
            ))}
          </Picker>
        </View>
        {!!medico && <Text style={styles.ajuda}>Valor da consulta: {formatarMoeda(medico.valorConsulta)}</Text>}

        {!!medicoId && (
          <SeletorAtendimento
            medicoId={medicoId}
            horarios={horarios}
            buscarOcupadas={buscarOcupadas}
            onChange={setEscolha}
            disabled={enviando}
          />
        )}

        <TituloSecao icone="chatbox-ellipses-outline" titulo="Observação (opcional)" />
        <CampoTexto
          placeholder="Ex.: retorno, exame para mostrar, prefere de manhã"
          value={observacao}
          onChangeText={setObservacao}
          multiline
          maxLength={500}
          editable={!enviando}
        />
        <Text style={styles.ajuda}>
          O pedido só vira consulta depois que a recepção aceitar. Se ela recusar, o motivo aparece
          em Minhas consultas.
        </Text>
      </ScrollView>

      <RodapeFormulario
        tituloSalvar="Enviar pedido"
        onSalvar={enviar}
        onCancelar={() => navigation.goBack()}
        salvando={enviando}
        desabilitado={!escolha.hora}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  conteudo: { padding: espaco.lg },
  picker: {
    borderWidth: 1.5,
    borderColor: cores.borda,
    borderRadius: raio.md,
    backgroundColor: cores.superficie,
    minHeight: 48,
    justifyContent: 'center',
    overflow: 'hidden',
    marginBottom: espaco.sm,
  },
  pickerInterno: { minHeight: 46, borderWidth: 0, backgroundColor: 'transparent', color: cores.texto },
  ajuda: { color: cores.textoSuave, fontSize: fonte.pequena, marginBottom: espaco.md },
});

export default PedirConsultaScreen;
