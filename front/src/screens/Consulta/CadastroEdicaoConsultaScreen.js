import { Picker } from '@react-native-picker/picker';
import { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AvisoErro, Carregando } from '../../components/Estados';
import { RodapeFormulario, TituloSecao } from '../../components/Formulario';
import SeletorData from '../../components/SeletorData';
import SeletorHora from '../../components/SeletorHora';
import { alerta } from '../../utils/alerta';
import { cancelada } from '../../utils/agenda';
import { formatarMoeda } from '../../utils/moeda';
import {
  DIAS_AGENDAMENTO,
  diasDeAtendimento,
  formatarData,
  horariosParaConsulta,
  paraISO,
  proximosDias,
} from '../../utils/datas';
import { listarConsultasMock, listarHorarios, salvarConsultaMock } from '../../services/consultas';
import { irParaLogin, listarMedicos, listarPacientes, sessaoExpirou } from '../../services/api';
import {
  agendarLembreteConsulta,
  cancelarLembreteConsulta,
  OPCOES_LEMBRETE,
  situacaoPush,
  verificarLembretes,
} from '../../services/notificacoes';
import { mensagemAgendamento, oferecerSms } from '../../services/sms';
import { cores, espaco, fonte, raio } from '../../theme';


const CadastroEdicaoConsultaScreen = ({ route, navigation }) => {
  const consultaOriginal = route.params?.consulta;
  const [medicos, setMedicos] = useState([]);
  const [pacientes, setPacientes] = useState([]);
  const [horarios, setHorarios] = useState([]);
  const [consultas, setConsultas] = useState([]);
  const [medicoId, setMedicoId] = useState(String(consultaOriginal?.medicoId || ''));
  const [pacienteId, setPacienteId] = useState(String(consultaOriginal?.pacienteId || ''));
  const [data, setData] = useState(consultaOriginal?.data || paraISO(new Date()));
  const [hora, setHora] = useState(consultaOriginal?.hora || '');
  // Nova consulta: 1 hora antes. Consultas antigas (sem lembreteMinutos) que
  // tinham lembrete usavam 1 hora antes.
  const [lembrete, setLembrete] = useState(
    String(
      consultaOriginal
        ? consultaOriginal.lembreteMinutos ?? (consultaOriginal.notificationId ? 60 : 0)
        : 60,
    ),
  );
  const [lembretes, setLembretes] = useState({ disponivel: false, motivo: 'Verificando...' });
  const [carregandoListas, setCarregandoListas] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    let ativo = true;
    Promise.all([
      listarMedicos(),
      listarPacientes(),
      // Sem horários/consultas o formulário ainda funciona, só sem marcar ocupados.
      listarHorarios().catch(() => []),
      listarConsultasMock().catch(() => []),
      verificarLembretes(),
    ])
      .then(([listaMedicos, listaPacientes, listaHorarios, listaConsultas, situacaoLembretes]) => {
        if (!ativo) return;
        setMedicos(listaMedicos);
        setPacientes(listaPacientes);
        setHorarios(listaHorarios);
        // Horário de consulta cancelada fica livre de novo
        setConsultas(listaConsultas.filter((c) => !cancelada(c)));
        setLembretes(situacaoLembretes);
        if (!situacaoLembretes.disponivel) setLembrete('0');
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

  const dias = useMemo(() => {
    const lista = proximosDias(DIAS_AGENDAMENTO);
    // Consulta em edição com data fora da faixa continua aparecendo.
    return consultaOriginal?.data && !lista.includes(consultaOriginal.data)
      ? [consultaOriginal.data, ...lista].sort()
      : lista;
  }, [consultaOriginal]);

  const diasAtendidos = useMemo(() => diasDeAtendimento(dias, medicoId, horarios), [dias, medicoId, horarios]);

  const grade = useMemo(() => {
    const resultado = horariosParaConsulta({
      data,
      medicoId,
      horarios,
      consultas,
      consultaId: consultaOriginal?.id,
    });
    const opcoes = resultado.opcoes.map((o) => ({ hora: o.hora, desabilitado: o.ocupado || o.passou }));
    // Hora salva fora da grade (ex.: 14:45) continua selecionável na edição.
    if (hora && !opcoes.some((o) => o.hora === hora) && data === consultaOriginal?.data) {
      opcoes.push({ hora, desabilitado: false });
      opcoes.sort((a, b) => a.hora.localeCompare(b.hora));
    }
    return { ...resultado, opcoes };
  }, [data, medicoId, horarios, consultas, consultaOriginal, hora]);

  // Consulta nova: ao escolher o médico, vai para o primeiro dia em que ele
  // atende e ainda tem horário livre (ou, sem atendimento cadastrado, o
  // primeiro dia com horário livre).
  useEffect(() => {
    if (consultaOriginal || carregandoListas || !medicoId) return;
    const temLivre = (d) =>
      horariosParaConsulta({ data: d, medicoId, horarios, consultas }).opcoes.some((o) => !o.ocupado && !o.passou);
    const melhor = dias.find((d) => diasAtendidos.has(d) && temLivre(d)) || dias.find(temLivre);
    if (melhor) setData(melhor);
  }, [medicoId, carregandoListas]);

  // Ao trocar médico ou dia, desmarca a hora se ela não estiver livre.
  useEffect(() => {
    if (hora && !grade.opcoes.some((o) => o.hora === hora && !o.desabilitado)) setHora('');
  }, [grade]);

  const medicoEscolhido = medicos.find((m) => String(m.id) === medicoId);
  const nomeMedico = medicoEscolhido?.nome || 'O médico';
  const livres = grade.opcoes.filter((o) => !o.desabilitado).length;

  const handleSave = async () => {
    setErro('');
    if (!medicoId || !pacienteId || !data || !hora) {
      setErro('Escolha paciente, médico, dia e horário.');
      return;
    }

    const [ano, mes, dia] = data.split('-').map(Number);
    const [horas, minutos] = hora.split(':').map(Number);
    if (new Date(ano, mes - 1, dia, horas, minutos) <= new Date()) {
      setErro('A consulta deve ser agendada para uma data e hora futuras.');
      return;
    }

    setSalvando(true);
    try {
      const medico = medicos.find((item) => String(item.id) === medicoId);
      const paciente = pacientes.find((item) => String(item.id) === pacienteId);
      const minutosLembrete = lembretes.disponivel ? Number(lembrete) : 0;
      // Depois do aviso, oferece o SMS de confirmação e volta para a lista.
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
        lembreteMinutos: minutosLembrete,
        notificationId: null,
      });

      const avisos = [];
      if (consultaOriginal?.notificationId) {
        try {
          await cancelarLembreteConsulta(consultaOriginal.notificationId);
        } catch (falhaCancelamento) {
          avisos.push(`Não foi possível apagar o lembrete anterior: ${falhaCancelamento.message}.`);
        }
      }

      if (minutosLembrete > 0) {
        let novoLembrete;
        try {
          novoLembrete = await agendarLembreteConsulta(salvo, salvo.medicoNome, minutosLembrete);
          await salvarConsultaMock({ ...salvo, notificationId: novoLembrete });
          const rotulo = OPCOES_LEMBRETE.find((o) => o.minutos === minutosLembrete)?.rotulo.toLowerCase();
          avisos.unshift(`Lembrete programado para ${rotulo}.`);
        } catch (falhaLembrete) {
          if (novoLembrete) await cancelarLembreteConsulta(novoLembrete).catch(() => {});
          avisos.unshift(`A consulta foi salva, mas sem lembrete: ${falhaLembrete.message}`);
          // Não deixa escolher lembrete de novo enquanto a tela estiver aberta.
          setLembretes({ disponivel: false, motivo: falhaLembrete.message });
        }
      }

      alerta(
        'Consulta agendada',
        [`${formatarData(data)} às ${hora} com ${salvo.medicoNome}.`, ...avisos].join('\n\n'),
        [{ text: 'OK', onPress: concluir }],
      );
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
    // Rolagem + área segura: em celulares pequenos os botões Salvar/Cancelar
    // ficavam fora da tela ou atrás da barra do sistema.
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
        {!!medicoEscolhido && (
          <Text style={styles.ajuda}>
            {consultaOriginal?.valor && String(consultaOriginal.medicoId) === medicoId
              ? `Valor combinado: ${formatarMoeda(consultaOriginal.valor)}`
              : `Valor da consulta: ${formatarMoeda(medicoEscolhido.valorConsulta)}`}
          </Text>
        )}

        <TituloSecao icone="calendar-outline" titulo="Dia" />
        <SeletorData dias={dias} valor={data} onChange={setData} destacados={diasAtendidos} disabled={salvando} />
        {diasAtendidos.size > 0 && (
          <Text style={styles.ajuda}>• Dias marcados com ponto: {nomeMedico} atende.</Text>
        )}

        <TituloSecao icone="time-outline" titulo={`Horário — ${formatarData(data)}`} />
        <Text style={styles.ajuda}>
          {grade.dentroDoAtendimento
            ? `Atendimento: ${grade.atendimento.join(' e ')}.`
            : `${nomeMedico} não tem atendimento cadastrado neste dia. Mostrando 07:00 às 19:30.`}
          {livres === 0 ? ' Nenhum horário livre: escolha outro dia.' : ''}
        </Text>
        <SeletorHora opcoes={grade.opcoes} valor={hora} onChange={setHora} />

        <TituloSecao icone="notifications-outline" titulo="Lembrete" />
        <View style={[styles.picker, !lembretes.disponivel && styles.pickerDesabilitado]}>
          <Picker
            selectedValue={lembretes.disponivel ? lembrete : '0'}
            onValueChange={setLembrete}
            enabled={lembretes.disponivel && !salvando}
            style={[styles.pickerInterno, !lembretes.disponivel && styles.pickerInternoDesabilitado]}
          >
            {OPCOES_LEMBRETE.map((opcao) => (
              <Picker.Item key={opcao.minutos} label={opcao.rotulo} value={String(opcao.minutos)} />
            ))}
          </Picker>
        </View>
        <Text style={styles.ajuda}>
          {lembretes.disponivel
            ? 'Notificação neste aparelho antes da consulta.'
            : lembretes.motivo}
        </Text>
        <Text style={styles.ajuda}>{situacaoPush().motivo}</Text>
      </ScrollView>

      <RodapeFormulario
        tituloSalvar="Salvar consulta"
        onSalvar={handleSave}
        onCancelar={() => navigation.goBack()}
        salvando={salvando}
        desabilitado={medicos.length === 0 || pacientes.length === 0 || !hora}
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
  pickerDesabilitado: { backgroundColor: cores.desabilitado, borderColor: cores.desabilitado },
  pickerInterno: { minHeight: 46, borderWidth: 0, backgroundColor: 'transparent', color: cores.texto },
  pickerInternoDesabilitado: { color: cores.textoDesabilitado },
  ajuda: { color: cores.textoSuave, fontSize: fonte.pequena, marginBottom: espaco.md },
});

export default CadastroEdicaoConsultaScreen;
