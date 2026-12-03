// Lista de médicos: GET /medicos, exclusão com confirmação (DELETE).
// Todas as chamadas passam por src/services/api.js (token, timeout, 401).
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import {
  LayoutAnimation,
  Pressable,
  SectionList,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Avatar from '../../components/Avatar';
import Botao from '../../components/Botao';
import CampoBusca from '../../components/CampoBusca';
import LinhaInfo from '../../components/LinhaInfo';
import { AvisoErro, Carregando, ErroCarregamento, ListaVazia } from '../../components/Estados';
import { alerta } from '../../utils/alerta';
import {
  excluirMedico as apiExcluirMedico,
  irParaLogin,
  listarMedicos,
  sessaoExpirou,
} from '../../services/api';
import { cores, espaco, fonte, raio, sombra } from '../../theme';
import { formatarMoeda } from '../../utils/moeda';

// Filtra por nome/especialidade e agrupa pela inicial (campos podem faltar).
const agruparEFiltrar = (medicos, busca) => {
  const termo = busca.toLowerCase();
  const grupos = medicos
    .filter(
      (m) =>
        (m.nome || '').toLowerCase().includes(termo) ||
        (m.especialidade || '').toLowerCase().includes(termo),
    )
    .reduce((acc, medico) => {
      const letra = (medico.nome?.[0] || '#').toUpperCase();
      (acc[letra] ||= []).push(medico);
      return acc;
    }, {});

  return Object.keys(grupos)
    .sort()
    .map((letra) => ({ title: letra, data: grupos[letra] }));
};

const MedicoCard = ({ medico, navigation, onExcluir }) => {
  const [aberto, setAberto] = useState(false);

  const alternar = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setAberto((a) => !a);
  };

  return (
    <View style={styles.card}>
      <Pressable
        onPress={alternar}
        style={styles.cardTopo}
        accessibilityRole="button"
        accessibilityState={{ expanded: aberto }}
      >
        <Avatar nome={medico.nome} fotoUri={medico.fotoUri} />
        <View style={styles.cardInfo}>
          <Text style={styles.nome}>{medico.nome}</Text>
          <Text style={styles.especialidade}>
            {medico.especialidade} · CRM {medico.crm}
          </Text>
        </View>
        <Ionicons
          name={aberto ? 'chevron-up' : 'chevron-down'}
          size={20}
          color={cores.primaria}
        />
      </Pressable>

      {aberto && (
        <View style={styles.detalhes}>
          <LinhaInfo icone="cash-outline" texto={`Consulta: ${formatarMoeda(medico.valorConsulta)}`} />
          <LinhaInfo icone="mail-outline" texto={medico.email} />
          <LinhaInfo icone="call-outline" texto={medico.telefone} />
          <LinhaInfo icone="location-outline" texto={medico.endereco} />

          <View style={styles.acoes}>
            <Botao
              titulo="Editar"
              icone="create-outline"
              variante="secundario"
              compacto
              style={styles.acao}
              onPress={() => navigation.navigate('MedicoForm', { medico })}
            />
            <Botao
              titulo="Excluir"
              icone="trash-outline"
              variante="perigo"
              compacto
              style={styles.acao}
              onPress={() => onExcluir(medico)}
            />
          </View>
        </View>
      )}
    </View>
  );
};

const Medico = ({ navigation }) => {
  const [medicos, setMedicos] = useState([]);
  const [busca, setBusca] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);

  const buscarMedicos = async () => {
    setCarregando(true);
    setErro(null);
    try {
      setMedicos(await listarMedicos());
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

  // Atualiza sempre que a tela recebe foco (ex.: volta do formulário).
  useFocusEffect(
    useCallback(() => {
      buscarMedicos();
    }, []),
  );

  const excluirMedico = async (medico) => {
    try {
      await apiExcluirMedico(medico.id);
      await buscarMedicos();
    } catch (e) {
      if (sessaoExpirou(e)) {
        irParaLogin(navigation);
        return;
      }
      alerta('Não foi possível excluir', e.message);
    }
  };

  const confirmarExclusao = (medico) => {
    alerta('Excluir médico', `Deseja realmente excluir ${medico.nome}?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Excluir', style: 'destructive', onPress: () => excluirMedico(medico) },
    ]);
  };

  if (carregando && medicos.length === 0) {
    return <Carregando texto="Carregando médicos..." />;
  }

  if (erro && medicos.length === 0) {
    return (
      <ErroCarregamento
        titulo="Não foi possível carregar os médicos."
        mensagem={erro}
        onTentarNovamente={buscarMedicos}
      />
    );
  }

  return (
    <SafeAreaView style={styles.tela} edges={['bottom', 'left', 'right']}>
      <View style={styles.topo}>
        <CampoBusca
          value={busca}
          onChangeText={setBusca}
          placeholder="Pesquisar Médico ou Especialidade"
        />
        {erro && <AvisoErro texto={`Não foi possível atualizar a lista: ${erro}`} />}
      </View>

      <SectionList
        sections={agruparEFiltrar(medicos, busca)}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <MedicoCard medico={item} navigation={navigation} onExcluir={confirmarExclusao} />
        )}
        renderSectionHeader={({ section: { title } }) => (
          <Text style={styles.secao}>{title}</Text>
        )}
        ListEmptyComponent={<ListaVazia icone="medkit-outline" texto="Nenhum médico encontrado." />}
        contentContainerStyle={styles.lista}
        stickySectionHeadersEnabled
        onRefresh={buscarMedicos}
        refreshing={carregando}
      />

      <View style={styles.rodape}>
        <Botao
          titulo="Cadastrar Novo Perfil"
          icone="person-add-outline"
          onPress={() => navigation.navigate('MedicoForm')}
        />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  topo: { paddingHorizontal: espaco.lg, paddingTop: espaco.lg },
  lista: { paddingHorizontal: espaco.lg, paddingBottom: espaco.lg },
  secao: {
    fontSize: fonte.pequena,
    fontWeight: '700',
    color: cores.primariaEscura,
    backgroundColor: cores.fundo,
    paddingVertical: espaco.xs,
  },
  rodape: {
    padding: espaco.lg,
    backgroundColor: cores.superficie,
    borderTopWidth: 1,
    borderTopColor: cores.borda,
  },
  card: {
    backgroundColor: cores.superficie,
    borderRadius: raio.md,
    marginBottom: espaco.sm,
    ...sombra,
  },
  cardTopo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.md,
    padding: espaco.lg,
  },
  cardInfo: { flex: 1 },
  nome: { fontSize: fonte.media, fontWeight: '700', color: cores.texto },
  especialidade: { fontSize: fonte.pequena, color: cores.textoSuave, marginTop: 2 },
  detalhes: {
    paddingHorizontal: espaco.lg,
    paddingBottom: espaco.lg,
    gap: espaco.sm,
    borderTopWidth: 1,
    borderTopColor: cores.borda,
    paddingTop: espaco.md,
  },
  acoes: { flexDirection: 'row', gap: espaco.sm, marginTop: espaco.sm },
  acao: { flex: 1 },
});

export default Medico;
