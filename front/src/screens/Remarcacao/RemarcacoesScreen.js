// Médico: consultas que ficaram fora dos horários de atendimento depois que
// ele mudou a agenda. Ele precisa remarcar cada uma (RemarcarConsulta).
import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Botao from '../../components/Botao';
import { AvisoErro, Carregando, ListaVazia } from '../../components/Estados';
import LinhaInfo from '../../components/LinhaInfo';
import { irParaLogin, sessaoExpirou } from '../../services/api';
import { listarConsultasMock } from '../../services/consultas';
import { cores, espaco, fonte, raio, sombra } from '../../theme';
import { consultasARemarcar } from '../../utils/agenda';
import { formatarData } from '../../utils/datas';

const RemarcacoesScreen = ({ navigation }) => {
  const [pendentes, setPendentes] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  const carregar = async () => {
    setCarregando(true);
    setErro('');
    try {
      setPendentes(consultasARemarcar(await listarConsultasMock()));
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

  if (carregando && pendentes.length === 0 && !erro) return <Carregando texto="Carregando consultas..." />;

  return (
    <SafeAreaView style={styles.tela} edges={['bottom', 'left', 'right']}>
      <FlatList
        data={pendentes}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.lista}
        onRefresh={carregar}
        refreshing={carregando}
        ListHeaderComponent={
          <View>
            {!!erro && <AvisoErro texto={erro} />}
            {pendentes.length > 0 && (
              <Text style={styles.explicacao}>
                Estas consultas ficaram fora dos seus horários de atendimento. Escolha um novo dia e
                horário para cada uma; o paciente vê a mudança em Minhas consultas.
              </Text>
            )}
          </View>
        }
        ListEmptyComponent={
          !erro && <ListaVazia icone="checkmark-done-outline" texto="Nenhuma consulta para remarcar." />
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.nome}>{item.pacienteNome}</Text>
            <LinhaInfo icone="time-outline" texto={`Marcada para ${formatarData(item.data)} às ${item.hora}`} />
            <Botao
              titulo="Escolher novo horário"
              icone="calendar-outline"
              compacto
              onPress={() => navigation.navigate('RemarcarConsulta', { consulta: item })}
              style={styles.botao}
            />
          </View>
        )}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  lista: { padding: espaco.lg },
  explicacao: { color: cores.textoSuave, fontSize: fonte.normal, marginBottom: espaco.md },
  card: {
    backgroundColor: cores.superficie,
    borderRadius: raio.md,
    padding: espaco.lg,
    marginBottom: espaco.sm,
    gap: espaco.sm,
    borderLeftWidth: 4,
    borderLeftColor: cores.alerta,
    ...sombra,
  },
  nome: { fontSize: fonte.media, fontWeight: '700', color: cores.texto },
  botao: { marginTop: espaco.xs },
});

export default RemarcacoesScreen;
