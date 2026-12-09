import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Carregando, ErroCarregamento, ListaVazia } from '../../components/Estados';
import LinhaInfo from '../../components/LinhaInfo';
import { irParaLogin, sessaoExpirou } from '../../services/api';
import { listarSmsEnviados } from '../../services/sms';
import { cores, espaco, fonte, raio, sombra } from '../../theme';

const formatarMomento = (iso) => {
  const [data, hora] = (iso || '').split('T');
  const [ano, mes, dia] = (data || '').split('-');
  return dia ? `${dia}/${mes}/${ano} às ${(hora || '').slice(0, 5)}` : '';
};

// Caixa de saída do gateway de SMS simulado (GET /sms). Só a recepção vê.
const SmsEnviadosScreen = ({ navigation }) => {
  const [mensagens, setMensagens] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  const carregar = async () => {
    setCarregando(true);
    setErro('');
    try {
      setMensagens(await listarSmsEnviados());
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
      carregar();
    }, [navigation]),
  );

  if (carregando && mensagens.length === 0) return <Carregando texto="Carregando SMS enviados..." />;
  if (erro) return <ErroCarregamento titulo="Não foi possível carregar" mensagem={erro} onTentarNovamente={carregar} />;

  return (
    <SafeAreaView style={styles.tela} edges={['bottom', 'left', 'right']}>
      <FlatList
        data={mensagens}
        keyExtractor={(sms) => String(sms.id)}
        contentContainerStyle={styles.lista}
        onRefresh={carregar}
        refreshing={carregando}
        ListHeaderComponent={
          <Text style={styles.aviso}>
            Gateway simulado: as mensagens ficam registradas aqui e não chegam a um celular. A lista
            é zerada quando a API reinicia.
          </Text>
        }
        ListEmptyComponent={<ListaVazia icone="chatbubble-outline" texto="Nenhum SMS enviado pelo servidor." />}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.mensagem}>{item.mensagem}</Text>
            <LinhaInfo icone="call-outline" texto={`Para: ${item.telefone}`} />
            <LinhaInfo icone="time-outline" texto={`${formatarMomento(item.enviadoEm)} · ${item.status}`} />
          </View>
        )}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  lista: { padding: espaco.lg, flexGrow: 1 },
  aviso: { color: cores.textoSuave, fontSize: fonte.pequena, marginBottom: espaco.md },
  card: {
    backgroundColor: cores.branco,
    borderRadius: raio.md,
    padding: espaco.lg,
    marginBottom: espaco.md,
    ...sombra,
  },
  mensagem: { color: cores.texto, fontSize: fonte.normal, marginBottom: espaco.sm },
});

export default SmsEnviadosScreen;
