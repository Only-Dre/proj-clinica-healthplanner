import { useEffect, useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import BotaoMenu from '../../components/BotaoMenu';
import { useStorage } from '../../hooks/useStorage';
import { cores, espaco, fonte, raio } from '../../theme';

const Logo = require('../../../assets/logo.png');

const MenuScreen = ({ navigation }) => {
  const { getItem } = useStorage();
  const [usuario, setUsuario] = useState(null);

  useEffect(() => {
    getItem('usuario').then((texto) => {
      try {
        setUsuario(texto ? JSON.parse(texto) : null);
      } catch {
        setUsuario(null);
      }
    });
  }, []);

  return (
    <SafeAreaView style={styles.tela} edges={['bottom', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.conteudo}>
        <View style={styles.cabecalho}>
          <Image style={styles.logo} source={Logo} resizeMode="contain" />
          <View style={styles.saudacao}>
            <Text style={styles.ola}>Olá{usuario?.nome ? `, ${usuario.nome}` : ''}!</Text>
            <Text style={styles.subtitulo}>Gerenciando sua Clínica</Text>
          </View>
        </View>

        <Text style={styles.secao}>Escolha qual seção deseja iniciar.</Text>
        <View style={styles.grid}>
          <BotaoMenu
            icone="medkit-outline"
            titulo="Médico(a)s"
            descricao="Cadastro e especialidades"
            onPress={() => navigation.navigate('Medicos')}
          />
          <BotaoMenu
            icone="people-outline"
            titulo="Pacientes"
            descricao="Fichas e contatos"
            onPress={() => navigation.navigate('Pacientes')}
          />
          <BotaoMenu
            icone="calendar-outline"
            titulo="Consultas"
            descricao="Agendar e cancelar"
            onPress={() => navigation.navigate('Consultas')}
          />
          <BotaoMenu
            icone="location-outline"
            titulo="Localização"
            descricao="Distância até a clínica"
            onPress={() => navigation.navigate('Localizacao')}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  conteudo: { padding: espaco.lg, gap: espaco.lg },
  cabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.md,
    backgroundColor: cores.superficie,
    borderRadius: raio.lg,
    padding: espaco.lg,
  },
  logo: { width: 64, height: 64 },
  saudacao: { flex: 1 },
  ola: { fontSize: fonte.titulo, fontWeight: '700', color: cores.texto },
  subtitulo: { fontSize: fonte.normal, color: cores.textoSuave, marginTop: 2 },
  secao: { fontSize: fonte.normal, color: cores.textoSuave },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: espaco.md },
});

export default MenuScreen;
