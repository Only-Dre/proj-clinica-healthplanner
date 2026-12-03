// O médico escolhe o novo dia e horário (dentro do atendimento dele) para uma
// consulta que ficou fora da agenda: PUT /consultas/{id}/remarcar.
import { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AvisoErro, Carregando } from '../../components/Estados';
import { RodapeFormulario } from '../../components/Formulario';
import SeletorAtendimento from '../../components/SeletorAtendimento';
import { alerta } from '../../utils/alerta';
import { irParaLogin, sessaoExpirou } from '../../services/api';
import { listarConsultasMock, listarHorarios, remarcarConsulta } from '../../services/consultas';
import { cores, espaco, fonte, raio, sombra } from '../../theme';
import { cancelada } from '../../utils/agenda';
import { formatarData } from '../../utils/datas';

const RemarcarConsultaScreen = ({ route, navigation }) => {
  const consulta = route.params.consulta;
  const [horarios, setHorarios] = useState([]);
  const [consultas, setConsultas] = useState([]);
  const [escolha, setEscolha] = useState({ data: '', hora: '' });
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    Promise.all([listarHorarios(), listarConsultasMock()])
      .then(([listaHorarios, listaConsultas]) => {
        setHorarios(listaHorarios);
        setConsultas(listaConsultas);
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

  // As consultas do próprio médico dizem quais horas já estão tomadas
  const buscarOcupadas = useCallback(
    (data) =>
      consultas
        .filter((c) => c.data === data && !cancelada(c) && c.id !== consulta.id)
        .map((c) => c.hora),
    [consultas, consulta.id],
  );

  const salvar = async () => {
    if (!escolha.hora) {
      setErro('Escolha o novo dia e horário.');
      return;
    }
    setErro('');
    setSalvando(true);
    try {
      await remarcarConsulta(consulta.id, escolha.data, escolha.hora);
      alerta(
        'Consulta remarcada',
        `${consulta.pacienteNome}: ${formatarData(escolha.data)} às ${escolha.hora}.`,
        [{ text: 'OK', onPress: () => navigation.goBack() }],
      );
    } catch (e) {
      if (sessaoExpirou(e)) {
        irParaLogin(navigation);
        return;
      }
      setErro(e.message);
    } finally {
      setSalvando(false);
    }
  };

  if (carregando) return <Carregando texto="Carregando sua agenda..." />;

  return (
    <SafeAreaView style={styles.tela} edges={['left', 'right']}>
      <ScrollView contentContainerStyle={styles.conteudo}>
        {!!erro && <AvisoErro texto={erro} />}
        <View style={styles.cartao}>
          <Text style={styles.nome}>{consulta.pacienteNome}</Text>
          <Text style={styles.antes}>
            Estava marcada para {formatarData(consulta.data)} às {consulta.hora}
          </Text>
        </View>

        <SeletorAtendimento
          medicoId={consulta.medicoId}
          horarios={horarios}
          buscarOcupadas={buscarOcupadas}
          onChange={setEscolha}
          disabled={salvando}
        />
      </ScrollView>

      <RodapeFormulario
        tituloSalvar="Remarcar"
        onSalvar={salvar}
        onCancelar={() => navigation.goBack()}
        salvando={salvando}
        desabilitado={!escolha.hora}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  conteudo: { padding: espaco.lg },
  cartao: {
    backgroundColor: cores.superficie,
    borderRadius: raio.lg,
    padding: espaco.lg,
    marginBottom: espaco.md,
    ...sombra,
  },
  nome: { fontSize: fonte.media, fontWeight: '700', color: cores.texto },
  antes: { fontSize: fonte.normal, color: cores.textoSuave, marginTop: espaco.xs },
});

export default RemarcarConsultaScreen;
