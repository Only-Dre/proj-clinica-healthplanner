import { Picker } from '@react-native-picker/picker';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import CampoTexto from '../../components/CampoTexto';
import { AvisoErro, Carregando } from '../../components/Estados';
import { RodapeFormulario, TituloSecao } from '../../components/Formulario';
import { alerta } from '../../utils/alerta';
import { salvarConsultaMock } from '../../services/consultas';
import { irParaLogin, listarMedicos, listarPacientes, sessaoExpirou } from '../../services/api';
import { agendarLembreteConsulta, cancelarLembreteConsulta } from '../../services/notificacoes';
import { mensagemAgendamento, oferecerSms } from '../../services/sms';
import { cores, espaco, fonte, raio } from '../../theme';

const CadastroEdicaoConsultaScreen = ({ route, navigation }) => {
  const consultaOriginal = route.params?.consulta;
  const [medicos, setMedicos] = useState([]);
  const [pacientes, setPacientes] = useState([]);
  const [medicoId, setMedicoId] = useState(String(consultaOriginal?.medicoId || ''));
  const [pacienteId, setPacienteId] = useState(String(consultaOriginal?.pacienteId || ''));
  const [data, setData] = useState(consultaOriginal?.data || '');
  const [hora, setHora] = useState(consultaOriginal?.hora || '');
  const [carregandoListas, setCarregandoListas] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    let ativo = true;
    Promise.all([listarMedicos(), listarPacientes()])
      .then(([listaMedicos, listaPacientes]) => {
        if (!ativo) return;
        setMedicos(listaMedicos);
        setPacientes(listaPacientes);
        if (!consultaOriginal) {
          setMedicoId(String(listaMedicos[0]?.id || ''));
          setPacienteId(String(listaPacientes[0]?.id || ''));
        }
      })
      .catch((falha) => {
        if (!ativo) return;
        if (sessaoExpirou(falha)) {
          irParaLogin(navigation);
          return;
        }
        setErro(falha.message);
      })
      .finally(() => {
        if (ativo) setCarregandoListas(false);
      });

    return () => {
      ativo = false;
    };
  }, [consultaOriginal, navigation]);

  const handleSave = async () => {
    setErro('');
    if (!medicoId || !pacienteId || !/^\d{4}-\d{2}-\d{2}$/.test(data) || !/^\d{2}:\d{2}$/.test(hora)) {
      setErro('Selecione médico e paciente e informe data (AAAA-MM-DD) e hora (HH:MM).');
      return;
    }

    const [ano, mes, dia] = data.split('-').map(Number);
    const [horas, minutos] = hora.split(':').map(Number);
    const dataHora = new Date(ano, mes - 1, dia, horas, minutos);
    if (
      dataHora.getFullYear() !== ano ||
      dataHora.getMonth() !== mes - 1 ||
      dataHora.getDate() !== dia ||
      horas > 23 ||
      minutos > 59
    ) {
      setErro('A data ou hora informada não é válida.');
      return;
    }
    if (dataHora <= new Date()) {
      setErro('A consulta deve ser agendada para uma data e hora futuras.');
      return;
    }

    setSalvando(true);
    try {
      const medico = medicos.find((item) => String(item.id) === medicoId);
      const paciente = pacientes.find((item) => String(item.id) === pacienteId);
      // Depois do aviso de sucesso, oferece o SMS de confirmação e volta para a lista.
      const concluir = () =>
        oferecerSms({
          telefone: paciente?.telefone,
          mensagem: mensagemAgendamento({ data, hora }, medico?.nome || 'o(a) médico(a)'),
          depois: () => navigation.goBack(),
        });
      const salvo = await salvarConsultaMock({
        ...(consultaOriginal || {}),
        medicoId: Number(medicoId),
        medicoNome: medico?.nome || 'médico(a)',
        pacienteId: Number(pacienteId),
        pacienteNome: paciente?.nome || 'paciente',
        data,
        hora,
        notificationId: null,
      });

      if (consultaOriginal?.notificationId) {
        try {
          await cancelarLembreteConsulta(consultaOriginal.notificationId);
        } catch (falhaCancelamento) {
          alerta(
            'Consulta salva',
            `Não foi possível substituir o lembrete anterior: ${falhaCancelamento.message}`,
            [{ text: 'OK', onPress: concluir }],
          );
          return;
        }
      }

      let novoLembrete;
      try {
        novoLembrete = await agendarLembreteConsulta(salvo, salvo.medicoNome);
        await salvarConsultaMock({ ...salvo, notificationId: novoLembrete });
        alerta('Consulta agendada', 'Um lembrete local foi programado para uma hora antes da consulta.', [
          { text: 'OK', onPress: concluir },
        ]);
      } catch (falhaLembrete) {
        let detalheCancelamento = '';
        if (novoLembrete) {
          try {
            await cancelarLembreteConsulta(novoLembrete);
          } catch (falhaCancelamento) {
            detalheCancelamento = ` Não foi possível cancelar a notificação incompleta: ${falhaCancelamento.message}`;
          }
        }
        alerta(
          'Consulta salva sem lembrete',
          `A consulta foi salva no mock server, mas não foi possível programar a notificação: ${falhaLembrete.message}.${detalheCancelamento}`,
          [{ text: 'OK', onPress: concluir }],
        );
      }
    } catch (falha) {
      if (sessaoExpirou(falha)) {
        irParaLogin(navigation);
        return;
      }
      setErro(falha.message);
    } finally {
      setSalvando(false);
    }
  };

  if (carregandoListas) {
    return <Carregando texto="Carregando médicos e pacientes..." />;
  }

  return (
    // Rolagem + área segura: com o teclado aberto ou em celulares pequenos, os
    // botões Salvar/Cancelar ficavam fora da tela ou atrás da barra do sistema.
    <SafeAreaView style={styles.tela} edges={['left', 'right']}>
      <ScrollView contentContainerStyle={styles.conteudo} keyboardShouldPersistTaps="handled">
        {!!erro && <AvisoErro texto={erro} />}

        <TituloSecao icone="people-outline" titulo="Quem participa" />
        <Text style={styles.label}>Paciente</Text>
        <View style={styles.picker}>
          <Picker selectedValue={pacienteId} onValueChange={setPacienteId} style={styles.pickerInterno}>
            {pacientes.map((paciente) => (
              <Picker.Item key={paciente.id} label={paciente.nome} value={String(paciente.id)} />
            ))}
          </Picker>
        </View>

        <Text style={styles.label}>Médico(a)</Text>
        <View style={styles.picker}>
          <Picker selectedValue={medicoId} onValueChange={setMedicoId} style={styles.pickerInterno}>
            {medicos.map((medico) => (
              <Picker.Item key={medico.id} label={medico.nome} value={String(medico.id)} />
            ))}
          </Picker>
        </View>

        <TituloSecao icone="time-outline" titulo="Quando" />
        <View style={styles.linha}>
          <CampoTexto
            label="Data (AAAA-MM-DD)"
            value={data}
            onChangeText={setData}
            placeholder="2026-12-31"
            keyboardType="numbers-and-punctuation"
            editable={!salvando}
            style={styles.coluna}
          />
          <CampoTexto
            label="Hora (HH:MM)"
            value={hora}
            onChangeText={setHora}
            placeholder="14:30"
            keyboardType="numbers-and-punctuation"
            editable={!salvando}
            style={styles.coluna}
          />
        </View>

        <Text style={styles.ajuda}>
          O app tentará enviar um lembrete local uma hora antes da consulta.
        </Text>
      </ScrollView>

      <RodapeFormulario
        tituloSalvar="Salvar consulta"
        onSalvar={handleSave}
        onCancelar={() => navigation.goBack()}
        salvando={salvando}
        desabilitado={medicos.length === 0 || pacientes.length === 0}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  conteudo: { padding: espaco.lg },
  label: {
    fontSize: fonte.pequena,
    fontWeight: '600',
    color: cores.texto,
    marginBottom: espaco.xs + 2,
  },
  picker: {
    borderWidth: 1.5,
    borderColor: cores.borda,
    borderRadius: raio.md,
    backgroundColor: cores.superficie,
    minHeight: 48,
    justifyContent: 'center',
    overflow: 'hidden',
    marginBottom: espaco.md,
  },
  pickerInterno: { minHeight: 46, borderWidth: 0, backgroundColor: 'transparent', color: cores.texto },
  linha: { flexDirection: 'row', gap: espaco.md },
  coluna: { flex: 1 },
  ajuda: { color: cores.textoSuave, fontSize: fonte.pequena },
});

export default CadastroEdicaoConsultaScreen;
