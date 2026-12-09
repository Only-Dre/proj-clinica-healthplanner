import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Botao from '../../components/Botao';
import { AvisoErro, Carregando, ListaVazia } from '../../components/Estados';
import LinhaInfo from '../../components/LinhaInfo';
import { alerta } from '../../utils/alerta';
import { excluirConsultaMock, listarConsultasMock } from '../../services/consultas';
import { cancelarLembreteConsulta, OPCOES_LEMBRETE, sincronizarLembretes } from '../../services/notificacoes';
import { cancelada, situacaoConsulta } from '../../utils/agenda';
import { formatarData } from '../../utils/datas';
import { formatarMoeda } from '../../utils/moeda';
import { mensagemCancelamento, oferecerSms } from '../../services/sms';
import { irParaLogin, listarMedicos, listarPacientes, sessaoExpirou } from '../../services/api';
import { cores, espaco, fonte, raio, sombra } from '../../theme';

const MESES = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];

// Bloco de data no canto do cartão ("15 / DEZ").
const Data = ({ data }) => {
  const [, mes, dia] = (data || '').split('-');
  return (
    <View style={styles.data}>
      <Text style={styles.dataDia}>{dia || '--'}</Text>
      <Text style={styles.dataMes}>{MESES[Number(mes) - 1] || ''}</Text>
    </View>
  );
};

const Consulta = ({ navigation }) => {
  const [consultas, setConsultas] = useState([]);
  const [medicos, setMedicos] = useState([]);
  const [pacientes, setPacientes] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [avisoLembretes, setAvisoLembretes] = useState('');

  const carregarDados = async () => {
    setCarregando(true);
    setErro('');
    try {
      const [dadosConsultas, dadosMedicos, dadosPacientes] = await Promise.all([
        listarConsultasMock(),
        listarMedicos(),
        listarPacientes(),
      ]);
      // Canceladas continuam na API para o histórico, mas saem da lista de trabalho
      setConsultas(dadosConsultas.filter((c) => !cancelada(c)));
      // Em segundo plano: lembretes deste aparelho seguem remarcações e
      // cancelamentos feitos em outro aparelho. Não segura a lista.
      sincronizarLembretes(dadosConsultas).then(({ reagendados, cancelados }) => {
        if (reagendados || cancelados) {
          setAvisoLembretes(
            [
              reagendados && `${reagendados} lembrete(s) reagendado(s) por remarcação`,
              cancelados && `${cancelados} lembrete(s) apagado(s) por cancelamento`,
            ]
              .filter(Boolean)
              .join(' · '),
          );
        }
      });
      setMedicos(dadosMedicos);
      setPacientes(dadosPacientes);
    } catch (falha) {
      if (sessaoExpirou(falha)) {
        irParaLogin(navigation);
        return;
      }
      setErro(falha.message);
    } finally {
      setCarregando(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      carregarDados();
    }, [navigation]),
  );

  const cancelarConsulta = (consulta) => {
    alerta('Cancelar consulta', 'Deseja cancelar esta consulta agendada?', [
      { text: 'Voltar', style: 'cancel' },
      {
        text: 'Cancelar consulta',
        style: 'destructive',
        onPress: async () => {
          try {
            await cancelarLembreteConsulta(consulta.notificationId);
            await excluirConsultaMock(consulta.id);
            await carregarDados();
            const paciente = pacientes.find((p) => String(p.id) === String(consulta.pacienteId));
            oferecerSms({
              telefone: paciente?.telefone,
              mensagem: mensagemCancelamento(consulta, nomePorId(medicos, consulta.medicoId)),
            });
          } catch (falha) {
            alerta('Não foi possível cancelar', falha.message);
          }
        },
      },
    ]);
  };

  const nomePorId = (lista, id) =>
    lista.find((item) => String(item.id) === String(id))?.nome || 'Não informado';

  if (carregando && consultas.length === 0) {
    return <Carregando texto="Carregando consultas..." />;
  }

  return (
    <SafeAreaView style={styles.tela} edges={['bottom', 'left', 'right']}>
      <FlatList
        data={consultas}
        keyExtractor={(consulta) => String(consulta.id)}
        contentContainerStyle={styles.lista}
        onRefresh={carregarDados}
        refreshing={carregando}
        ListHeaderComponent={
          erro ? (
            <View>
              <AvisoErro texto={erro} />
              <Botao titulo="Tentar novamente" icone="refresh" variante="secundario" onPress={carregarDados} />
            </View>
          ) : avisoLembretes ? (
            <LinhaInfo icone="notifications-outline" texto={avisoLembretes} />
          ) : null
        }
        ListEmptyComponent={
          !erro ? <ListaVazia icone="calendar-outline" texto="Nenhuma consulta agendada." /> : null
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.cardTopo}>
              <Data data={item.data} />
              <View style={styles.cardInfo}>
                <Text style={styles.nome}>{nomePorId(pacientes, item.pacienteId)}</Text>
                <LinhaInfo icone="medkit-outline" texto={`Médico(a): ${nomePorId(medicos, item.medicoId)}`} />
                <LinhaInfo icone="time-outline" texto={`Data: ${formatarData(item.data)} às ${item.hora}`} />
                <LinhaInfo icone="cash-outline" texto={formatarMoeda(item.valor)} />
                {situacaoConsulta(item) === 'A remarcar' && (
                  <LinhaInfo icone="alert-circle-outline" texto="A remarcar: ficou fora dos horários do médico" />
                )}
                {!!item.notificationId && (
                  <LinhaInfo
                    icone="notifications-outline"
                    texto={`Lembrete: ${
                      OPCOES_LEMBRETE.find((o) => o.minutos === item.lembreteMinutos)?.rotulo.toLowerCase() ||
                      'ativado'
                    }`}
                  />
                )}
              </View>
            </View>
            <View style={styles.acoes}>
              <Botao
                titulo="Editar"
                icone="create-outline"
                variante="secundario"
                compacto
                style={styles.acao}
                onPress={() => navigation.navigate('ConsultaForm', { consulta: item })}
              />
              <Botao
                titulo="Cancelar"
                icone="close-circle-outline"
                variante="perigo"
                compacto
                style={styles.acao}
                onPress={() => cancelarConsulta(item)}
              />
            </View>
          </View>
        )}
      />
      <View style={styles.rodape}>
        <Botao
          titulo="Agendar consulta"
          icone="add-circle-outline"
          onPress={() => navigation.navigate('ConsultaForm')}
        />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  lista: { padding: espaco.lg, gap: espaco.sm },
  card: {
    backgroundColor: cores.superficie,
    borderRadius: raio.md,
    padding: espaco.lg,
    gap: espaco.md,
    ...sombra,
  },
  cardTopo: { flexDirection: 'row', gap: espaco.md },
  cardInfo: { flex: 1, gap: espaco.xs },
  nome: { fontSize: fonte.media, fontWeight: '700', color: cores.texto },
  data: {
    width: 56,
    paddingVertical: espaco.sm,
    borderRadius: raio.md,
    backgroundColor: cores.primariaClara,
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
  dataDia: { fontSize: fonte.titulo, fontWeight: '800', color: cores.primariaEscura },
  dataMes: { fontSize: 12, fontWeight: '700', color: cores.primaria },
  acoes: { flexDirection: 'row', gap: espaco.sm },
  acao: { flex: 1 },
  rodape: {
    padding: espaco.lg,
    backgroundColor: cores.superficie,
    borderTopWidth: 1,
    borderTopColor: cores.borda,
  },
});

export default Consulta;
