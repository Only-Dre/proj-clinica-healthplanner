// Recepção: pedidos de consulta feitos pelos pacientes. Pendentes primeiro (o
// mais antigo no topo); aceitar cria a consulta, recusar exige um motivo.
import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import { SectionList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Botao from '../../components/Botao';
import CampoTexto from '../../components/CampoTexto';
import { AvisoErro, Carregando, ListaVazia } from '../../components/Estados';
import LinhaInfo from '../../components/LinhaInfo';
import Selo from '../../components/Selo';
import { alerta } from '../../utils/alerta';
import { irParaLogin, sessaoExpirou } from '../../services/api';
import { aceitarPedido, listarPedidos, recusarPedido } from '../../services/consultas';
import { cores, espaco, fonte, raio, sombra } from '../../theme';
import { formatarData } from '../../utils/datas';
import { situacaoPedido } from '../../utils/agenda';

const PedidosScreen = ({ navigation }) => {
  const [pedidos, setPedidos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [recusando, setRecusando] = useState(null); // id do pedido com o campo de motivo aberto
  const [motivo, setMotivo] = useState('');
  const [ocupado, setOcupado] = useState(null);

  const carregar = async () => {
    setCarregando(true);
    setErro('');
    try {
      setPedidos(await listarPedidos());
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
    }, []),
  );

  const executar = async (pedido, acao, mensagem) => {
    setOcupado(pedido.id);
    try {
      await acao();
      setRecusando(null);
      setMotivo('');
      await carregar();
      alerta(mensagem.titulo, mensagem.texto);
    } catch (e) {
      if (sessaoExpirou(e)) {
        irParaLogin(navigation);
        return;
      }
      alerta('Não foi possível concluir', e.message);
    } finally {
      setOcupado(null);
    }
  };

  const aceitar = (pedido) =>
    alerta(
      'Aceitar pedido',
      `Marcar ${pedido.pacienteNome} com ${pedido.medicoNome} em ${formatarData(pedido.data)} às ${pedido.hora}?`,
      [
        { text: 'Voltar', style: 'cancel' },
        {
          text: 'Aceitar',
          onPress: () =>
            executar(pedido, () => aceitarPedido(pedido.id), {
              titulo: 'Consulta marcada',
              texto: `${pedido.pacienteNome} já vê a consulta em Minhas consultas.`,
            }),
        },
      ],
    );

  const recusar = (pedido) => {
    if (!motivo.trim()) {
      alerta('Informe o motivo', 'O paciente vê o motivo da recusa.');
      return;
    }
    executar(pedido, () => recusarPedido(pedido.id, motivo.trim()), {
      titulo: 'Pedido recusado',
      texto: 'O paciente vê o motivo em Minhas consultas.',
    });
  };

  if (carregando && pedidos.length === 0 && !erro) return <Carregando texto="Carregando pedidos..." />;

  const pendentes = pedidos
    .filter((p) => p.status === 'pendente')
    .sort((a, b) => a.criadoEm.localeCompare(b.criadoEm));
  const respondidos = pedidos.filter((p) => p.status !== 'pendente').slice(0, 20);
  const secoes = [
    { title: `Aguardando resposta (${pendentes.length})`, data: pendentes, vazio: 'Nenhum pedido pendente.' },
    { title: 'Respondidos recentemente', data: respondidos, vazio: 'Nenhum pedido respondido.' },
  ];

  return (
    <SafeAreaView style={styles.tela} edges={['bottom', 'left', 'right']}>
      <SectionList
        sections={secoes}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.lista}
        stickySectionHeadersEnabled={false}
        onRefresh={carregar}
        refreshing={carregando}
        ListHeaderComponent={!!erro && <AvisoErro texto={erro} />}
        renderSectionHeader={({ section }) => (
          <View>
            <Text style={styles.secao}>{section.title}</Text>
            {section.data.length === 0 && <ListaVazia icone="mail-open-outline" texto={section.vazio} />}
          </View>
        )}
        renderItem={({ item }) => {
          const pendente = item.status === 'pendente';
          return (
            <View style={[styles.card, !pendente && styles.cardRespondido]}>
              <View style={styles.topo}>
                <Text style={styles.nome}>{item.pacienteNome}</Text>
                <Selo texto={situacaoPedido(item)} />
              </View>
              <LinhaInfo icone="medkit-outline" texto={item.medicoNome} />
              <LinhaInfo icone="time-outline" texto={`${formatarData(item.data)} às ${item.hora}`} />
              {!!item.observacao && <LinhaInfo icone="chatbox-ellipses-outline" texto={item.observacao} />}
              {!!item.motivoRecusa && <LinhaInfo icone="close-circle-outline" texto={item.motivoRecusa} />}

              {pendente && recusando !== item.id && (
                <View style={styles.acoes}>
                  <Botao
                    titulo="Aceitar"
                    icone="checkmark"
                    compacto
                    carregando={ocupado === item.id}
                    onPress={() => aceitar(item)}
                    style={styles.acao}
                  />
                  <Botao
                    titulo="Recusar"
                    icone="close"
                    variante="perigo"
                    compacto
                    disabled={ocupado === item.id}
                    onPress={() => {
                      setRecusando(item.id);
                      setMotivo('');
                    }}
                    style={styles.acao}
                  />
                </View>
              )}

              {pendente && recusando === item.id && (
                <View>
                  <CampoTexto
                    label="Motivo da recusa (o paciente vê)"
                    placeholder="Ex.: médico sem agenda nesse dia; sugerimos outro horário"
                    value={motivo}
                    onChangeText={setMotivo}
                    multiline
                    maxLength={500}
                  />
                  <View style={styles.acoes}>
                    <Botao
                      titulo="Voltar"
                      variante="contorno"
                      compacto
                      onPress={() => setRecusando(null)}
                      style={styles.acao}
                    />
                    <Botao
                      titulo="Confirmar recusa"
                      variante="perigo"
                      compacto
                      carregando={ocupado === item.id}
                      onPress={() => recusar(item)}
                      style={styles.acao}
                    />
                  </View>
                </View>
              )}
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
  secao: { fontSize: fonte.media, fontWeight: '700', color: cores.texto, marginTop: espaco.md, marginBottom: espaco.sm },
  card: {
    backgroundColor: cores.superficie,
    borderRadius: raio.md,
    padding: espaco.lg,
    marginBottom: espaco.sm,
    gap: espaco.sm,
    ...sombra,
  },
  cardRespondido: { opacity: 0.75 },
  topo: { flexDirection: 'row', alignItems: 'center', gap: espaco.sm },
  nome: { flex: 1, fontSize: fonte.media, fontWeight: '700', color: cores.texto },
  acoes: { flexDirection: 'row', gap: espaco.sm, marginTop: espaco.xs },
  acao: { flex: 1 },
});

export default PedidosScreen;
