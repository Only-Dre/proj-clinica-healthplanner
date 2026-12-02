// Lista de pacientes: GET /pacientes, exclusão com confirmação (DELETE).
// Todas as chamadas passam por src/services/api.js (token, timeout, 401).
import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Avatar from '../../components/Avatar';
import Botao from '../../components/Botao';
import CampoBusca from '../../components/CampoBusca';
import LinhaInfo from '../../components/LinhaInfo';
import { AvisoErro, Carregando, ErroCarregamento, ListaVazia } from '../../components/Estados';
import { alerta } from '../../utils/alerta';
import {
  excluirPaciente as apiExcluirPaciente,
  irParaLogin,
  listarPacientes,
  sessaoExpirou,
} from '../../services/api';
import { cores, espaco, fonte, raio, sombra } from '../../theme';

const PacienteCard = ({ paciente, navigation, onExcluir }) => (
  <View style={styles.card}>
    <View style={styles.cardTopo}>
      <Avatar nome={paciente.nome} fotoUri={paciente.fotoUri} />
      <View style={styles.cardInfo}>
        <Text style={styles.nome}>{paciente.nome}</Text>
        <Text style={styles.sub}>CPF {paciente.cpf}</Text>
      </View>
    </View>

    <LinhaInfo icone="gift-outline" texto={paciente.dataNascimento} />
    <LinhaInfo icone="call-outline" texto={paciente.telefone} />
    <LinhaInfo icone="mail-outline" texto={paciente.email} />

    <View style={styles.acoes}>
      <Botao
        titulo="Editar"
        icone="create-outline"
        variante="secundario"
        compacto
        style={styles.acao}
        onPress={() => navigation.navigate('PacienteForm', { paciente })}
      />
      <Botao
        titulo="Excluir"
        icone="trash-outline"
        variante="perigo"
        compacto
        style={styles.acao}
        onPress={() => onExcluir(paciente)}
      />
    </View>
  </View>
);

const Paciente = ({ navigation }) => {
  const [pacientes, setPacientes] = useState([]);
  const [busca, setBusca] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);

  const buscarPacientes = async () => {
    setCarregando(true);
    setErro(null);
    try {
      setPacientes(await listarPacientes());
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
      buscarPacientes();
    }, []),
  );

  const excluirPaciente = async (paciente) => {
    try {
      await apiExcluirPaciente(paciente.id);
      await buscarPacientes();
    } catch (e) {
      if (sessaoExpirou(e)) {
        irParaLogin(navigation);
        return;
      }
      alerta('Erro', `Não foi possível excluir o paciente.\n${e.message}`);
    }
  };

  const confirmarExclusao = (paciente) => {
    alerta('Excluir paciente', `Deseja realmente excluir ${paciente.nome}?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Excluir', style: 'destructive', onPress: () => excluirPaciente(paciente) },
    ]);
  };

  const termo = busca.toLowerCase();
  const filtrados = pacientes.filter(
    (p) => (p.nome || '').toLowerCase().includes(termo) || (p.cpf || '').includes(busca),
  );

  if (carregando && pacientes.length === 0) {
    return <Carregando texto="Carregando pacientes..." />;
  }

  if (erro && pacientes.length === 0) {
    return (
      <ErroCarregamento
        titulo="Não foi possível carregar os pacientes."
        mensagem={erro}
        onTentarNovamente={buscarPacientes}
      />
    );
  }

  return (
    <SafeAreaView style={styles.tela} edges={['bottom', 'left', 'right']}>
      <View style={styles.topo}>
        <CampoBusca
          value={busca}
          onChangeText={setBusca}
          placeholder="Pesquisar paciente por nome ou CPF"
        />
        {erro && <AvisoErro texto={`Não foi possível atualizar a lista: ${erro}`} />}
      </View>

      <FlatList
        data={filtrados}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <PacienteCard paciente={item} navigation={navigation} onExcluir={confirmarExclusao} />
        )}
        contentContainerStyle={styles.lista}
        onRefresh={buscarPacientes}
        refreshing={carregando}
        ListEmptyComponent={<ListaVazia icone="people-outline" texto="Nenhum paciente encontrado." />}
      />

      <View style={styles.rodape}>
        <Botao
          titulo="Cadastrar Novo Paciente"
          icone="person-add-outline"
          onPress={() => navigation.navigate('PacienteForm')}
        />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  topo: { paddingHorizontal: espaco.lg, paddingTop: espaco.lg },
  lista: { paddingHorizontal: espaco.lg, paddingBottom: espaco.lg },
  rodape: {
    padding: espaco.lg,
    backgroundColor: cores.superficie,
    borderTopWidth: 1,
    borderTopColor: cores.borda,
  },
  card: {
    backgroundColor: cores.superficie,
    borderRadius: raio.md,
    padding: espaco.lg,
    marginBottom: espaco.sm,
    gap: espaco.sm,
    ...sombra,
  },
  cardTopo: { flexDirection: 'row', alignItems: 'center', gap: espaco.md, marginBottom: espaco.xs },
  cardInfo: { flex: 1 },
  nome: { fontSize: fonte.media, fontWeight: '700', color: cores.texto },
  sub: { fontSize: fonte.pequena, color: cores.textoSuave, marginTop: 2 },
  acoes: { flexDirection: 'row', gap: espaco.sm, marginTop: espaco.sm },
  acao: { flex: 1 },
});

export default Paciente;
