// Especialidades: listar, cadastrar, renomear e excluir (json-server, porta 3000).
import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Botao from '../../components/Botao';
import CampoTexto from '../../components/CampoTexto';
import { AvisoErro, Carregando, ListaVazia } from '../../components/Estados';
import { alerta } from '../../utils/alerta';
import {
  excluirEspecialidade,
  listarEspecialidades,
  salvarEspecialidade,
} from '../../services/consultas';
import { cores, espaco, fonte, raio, sombra } from '../../theme';

const EspecialidadesScreen = () => {
  const [especialidades, setEspecialidades] = useState([]);
  const [nome, setNome] = useState('');
  const [editando, setEditando] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');

  const carregar = async () => {
    setCarregando(true);
    setErro('');
    try {
      setEspecialidades(await listarEspecialidades());
    } catch (e) {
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

  const limpar = () => {
    setNome('');
    setEditando(null);
  };

  const salvar = async () => {
    const texto = nome.trim();
    if (!texto) {
      setErro('Informe o nome da especialidade.');
      return;
    }
    const repetida = especialidades.some(
      (e) => e.nome.toLowerCase() === texto.toLowerCase() && e.id !== editando?.id,
    );
    if (repetida) {
      setErro('Essa especialidade já está cadastrada.');
      return;
    }

    setSalvando(true);
    setErro('');
    try {
      await salvarEspecialidade(editando ? { ...editando, nome: texto } : { nome: texto });
      limpar();
      await carregar();
    } catch (e) {
      setErro(e.message);
    } finally {
      setSalvando(false);
    }
  };

  const confirmarExclusao = (especialidade) => {
    alerta('Excluir especialidade', `Deseja realmente excluir ${especialidade.nome}?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: async () => {
          try {
            await excluirEspecialidade(especialidade.id);
            if (editando?.id === especialidade.id) limpar();
            await carregar();
          } catch (e) {
            alerta('Não foi possível excluir', e.message);
          }
        },
      },
    ]);
  };

  if (carregando && especialidades.length === 0 && !erro) {
    return <Carregando texto="Carregando especialidades..." />;
  }

  return (
    <SafeAreaView style={styles.tela} edges={['bottom', 'left', 'right']}>
      <FlatList
        data={especialidades}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.lista}
        onRefresh={carregar}
        refreshing={carregando}
        ListHeaderComponent={
          <View style={styles.cartao}>
            <Text style={styles.titulo}>
              {editando ? `Renomear "${editando.nome}"` : 'Nova especialidade'}
            </Text>
            <CampoTexto
              placeholder="Ex.: Ortopedia"
              value={nome}
              onChangeText={setNome}
              onSubmitEditing={salvar}
              autoCapitalize="words"
              accessibilityLabel="Nome da especialidade"
            />
            {!!erro && <AvisoErro texto={erro} />}
            <View style={styles.linha}>
              {editando && (
                <Botao titulo="Cancelar" variante="contorno" onPress={limpar} style={styles.flex} />
              )}
              <Botao
                titulo={editando ? 'Salvar alteração' : 'Adicionar'}
                icone={editando ? 'checkmark' : 'add'}
                onPress={salvar}
                carregando={salvando}
                style={styles.flex}
              />
            </View>
          </View>
        }
        ListEmptyComponent={<ListaVazia icone="ribbon-outline" texto="Nenhuma especialidade cadastrada." />}
        renderItem={({ item }) => (
          <View style={styles.item}>
            <Text style={styles.nome}>{item.nome}</Text>
            <Botao
              titulo="Editar"
              variante="texto"
              compacto
              onPress={() => {
                setEditando(item);
                setNome(item.nome);
                setErro('');
              }}
            />
            <Botao
              titulo="Excluir"
              variante="texto"
              compacto
              onPress={() => confirmarExclusao(item)}
            />
          </View>
        )}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  lista: { padding: espaco.lg, gap: espaco.sm },
  cartao: {
    backgroundColor: cores.superficie,
    borderRadius: raio.lg,
    padding: espaco.lg,
    marginBottom: espaco.md,
    ...sombra,
  },
  titulo: { fontSize: fonte.media, fontWeight: '700', color: cores.texto, marginBottom: espaco.md },
  linha: { flexDirection: 'row', gap: espaco.md },
  flex: { flex: 1 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: cores.superficie,
    borderRadius: raio.md,
    paddingLeft: espaco.lg,
    paddingVertical: espaco.xs,
    ...sombra,
  },
  nome: { flex: 1, fontSize: fonte.normal, color: cores.texto, fontWeight: '600' },
});

export default EspecialidadesScreen;
