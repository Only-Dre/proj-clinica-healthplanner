// Próximas consultas e histórico (realizadas e canceladas).
// - Paciente logado ("Minhas consultas"): as dele e os pedidos de consulta, sem parâmetro.
// - Médico ou recepção: histórico de um paciente (route.params.paciente).
//   A API já limita o médico às consultas dele.
import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useLayoutEffect, useState } from 'react';
import { SectionList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Botao from '../../components/Botao';
import { AvisoErro, Carregando, ListaVazia } from '../../components/Estados';
import LinhaInfo from '../../components/LinhaInfo';
import Selo from '../../components/Selo';
import { irParaLogin, listarMedicos, request, sessaoExpirou } from '../../services/api';
import { desistirPedido, listarPedidos } from '../../services/consultas';
import { alerta } from '../../utils/alerta';
import { cores, espaco, fonte, raio, sombra } from '../../theme';
import { separarHistorico, situacaoConsulta, situacaoPedido } from '../../utils/agenda';
import { formatarData, rotuloDia } from '../../utils/datas';
import { formatarMoeda } from '../../utils/moeda';

const HistoricoConsultasScreen = ({ route, navigation }) => {
  const paciente = route.params?.paciente;
  const [consultas, setConsultas] = useState([]);
  const [medicos, setMedicos] = useState([]);
  const [pedidos, setPedidos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  useLayoutEffect(() => {
    navigation.setOptions({ title: paciente ? `Histórico · ${paciente.nome}` : 'Minhas consultas' });
  }, [navigation, paciente]);

  const carregar = async () => {
    setCarregando(true);
    setErro('');
    try {
      const [lista, listaMedicos, listaPedidos] = await Promise.all([
        request(paciente ? `/consultas?pacienteId=${paciente.id}` : '/consultas'),
        listarMedicos(),
        paciente ? [] : listarPedidos(),
      ]);
      setConsultas(lista);
      setMedicos(listaMedicos);
      // Aceitos já viraram consulta; desistências não interessam mais
      setPedidos(listaPedidos.filter((p) => p.status === 'pendente' || p.status === 'recusado'));
    } catch (e) {
      if (sessaoExpirou(e)) {
        irParaLogin(navigation);
        return;
      }
      setErro(e.message);
    } finally {
      setCarregando(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      carregar();
    }, [paciente?.id]),
  );

  if (carregando && consultas.length === 0 && !erro) {
    return <Carregando texto="Carregando consultas..." />;
  }

  const desistir = (pedido) =>
    alerta('Desistir do pedido', `Desistir do pedido de ${formatarData(pedido.data)} às ${pedido.hora}?`, [
      { text: 'Voltar', style: 'cancel' },
      {
        text: 'Desistir',
        style: 'destructive',
        onPress: async () => {
          try {
            await desistirPedido(pedido.id);
            await carregar();
          } catch (e) {
            alerta('Não foi possível desistir', e.message);
          }
        },
      },
    ]);

  const { proximas, historico } = separarHistorico(consultas);
  const secoes = [
    ...(pedidos.length
      ? [{ title: `Pedidos (${pedidos.length})`, data: pedidos.map((p) => ({ ...p, ehPedido: true })) }]
      : []),
    { title: `Próximas (${proximas.length})`, data: proximas, vazio: 'Nenhuma consulta marcada.' },
    { title: `Histórico (${historico.length})`, data: historico, vazio: 'Nenhuma consulta no histórico.' },
  ];
  const medicoDe = (id) => medicos.find((m) => String(m.id) === String(id));

  return (
    <SafeAreaView style={styles.tela} edges={['bottom', 'left', 'right']}>
      <SectionList
        sections={secoes}
        keyExtractor={(item) => `${item.ehPedido ? 'p' : 'c'}${item.id}`}
        contentContainerStyle={styles.lista}
        stickySectionHeadersEnabled={false}
        onRefresh={carregar}
        refreshing={carregando}
        ListHeaderComponent={!!erro && <AvisoErro texto={erro} />}
        renderSectionHeader={({ section }) => (
          <View>
            <Text style={styles.secao}>{section.title}</Text>
            {section.data.length === 0 && <ListaVazia icone="calendar-clear-outline" texto={section.vazio} />}
          </View>
        )}
        renderItem={({ item }) => {
          if (item.ehPedido) {
            const pendente = item.status === 'pendente';
            return (
              <View style={[styles.card, styles.cardPedido]}>
                <View style={styles.info}>
                  <View style={styles.linhaTopo}>
                    <Text style={styles.nome} numberOfLines={1}>
                      {item.medicoNome}
                    </Text>
                    <Selo texto={situacaoPedido(item)} />
                  </View>
                  <LinhaInfo icone="time-outline" texto={`Pedido para ${formatarData(item.data)} às ${item.hora}`} />
                  {!!item.motivoRecusa && (
                    <LinhaInfo icone="information-circle-outline" texto={`Motivo: ${item.motivoRecusa}`} />
                  )}
                  {pendente && (
                    <Botao titulo="Desistir do pedido" variante="contorno" compacto onPress={() => desistir(item)} />
                  )}
                </View>
              </View>
            );
          }
          const situacao = situacaoConsulta(item);
          const { dia, mes } = rotuloDia(item.data);
          const medico = medicoDe(item.medicoId);
          return (
            <View style={[styles.card, situacao === 'Cancelada' && styles.cardCancelado]}>
              <View style={styles.data}>
                <Text style={styles.dataDia}>{dia}</Text>
                <Text style={styles.dataMes}>{mes.toUpperCase()}</Text>
              </View>
              <View style={styles.info}>
                <View style={styles.linhaTopo}>
                  <Text style={styles.nome} numberOfLines={1}>
                    {item.medicoNome || medico?.nome}
                  </Text>
                  <Selo texto={situacao} />
                </View>
                {!!medico?.especialidade && <LinhaInfo icone="ribbon-outline" texto={medico.especialidade} />}
                <LinhaInfo icone="time-outline" texto={`${formatarData(item.data)} às ${item.hora}`} />
                <LinhaInfo icone="cash-outline" texto={formatarMoeda(item.valor)} />
                {situacao === 'A remarcar' && (
                  <Text style={styles.aviso}>
                    O médico mudou os horários de atendimento e vai remarcar esta consulta.
                  </Text>
                )}
              </View>
            </View>
          );
        }}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  lista: { padding: espaco.lg },
  secao: {
    fontSize: fonte.media,
    fontWeight: '700',
    color: cores.texto,
    marginTop: espaco.md,
    marginBottom: espaco.sm,
  },
  card: {
    flexDirection: 'row',
    gap: espaco.md,
    backgroundColor: cores.superficie,
    borderRadius: raio.md,
    padding: espaco.lg,
    marginBottom: espaco.sm,
    ...sombra,
  },
  cardCancelado: { opacity: 0.7 },
  cardPedido: { borderLeftWidth: 4, borderLeftColor: cores.alerta },
  data: {
    width: 52,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: cores.primariaClara,
    borderRadius: raio.md,
    paddingVertical: espaco.sm,
  },
  dataDia: { fontSize: fonte.titulo, fontWeight: '800', color: cores.primariaEscura },
  dataMes: { fontSize: 11, fontWeight: '700', color: cores.primariaEscura },
  info: { flex: 1, gap: espaco.xs },
  linhaTopo: { flexDirection: 'row', alignItems: 'center', gap: espaco.sm },
  nome: { flex: 1, fontSize: fonte.media, fontWeight: '700', color: cores.texto },
  aviso: { color: cores.alerta, fontSize: fonte.pequena, fontWeight: '600' },
});

export default HistoricoConsultasScreen;
