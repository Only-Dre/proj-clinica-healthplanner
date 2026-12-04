import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import BotaoMenu from '../../components/BotaoMenu';
import { useStorage } from '../../hooks/useStorage';
import { irParaLogin, logout } from '../../services/api';
import { listarConsultasMock, listarPedidos } from '../../services/consultas';
import { consultasARemarcar } from '../../utils/agenda';
import { alerta } from '../../utils/alerta';
import { cores, espaco, fonte, raio } from '../../theme';

const Logo = require('../../../assets/logo.png');

const SUBTITULO = {
  recepcao: 'Gerenciando sua Clínica',
  medico: 'Área do médico',
  paciente: 'Área do paciente',
};

// Cada perfil vê só as áreas dele. A API também confere: médico e paciente
// não conseguem alterar cadastros nem agendar, mesmo chamando a rota direto.
const LOCALIZACAO = {
  icone: 'location-outline',
  titulo: 'Localização',
  descricao: 'Distância até a clínica',
  tela: 'Localizacao',
};
const MENU = {
  recepcao: [
    { icone: 'medkit-outline', titulo: 'Médico(a)s', descricao: 'Cadastro e contatos', tela: 'Medicos' },
    { icone: 'people-outline', titulo: 'Pacientes', descricao: 'Fichas e histórico', tela: 'Pacientes' },
    { icone: 'calendar-outline', titulo: 'Consultas', descricao: 'Agendar e cancelar', tela: 'Consultas' },
    { icone: 'mail-unread-outline', titulo: 'Pedidos de consulta', descricao: 'Aceitar ou recusar', tela: 'Pedidos' },
    { icone: 'today-outline', titulo: 'Agenda do médico', descricao: 'Próximas consultas por dia', tela: 'AgendaMedico' },
    { icone: 'ribbon-outline', titulo: 'Especialidades', descricao: 'Áreas de atendimento', tela: 'Especialidades' },
    { icone: 'time-outline', titulo: 'Horários', descricao: 'Agenda semanal dos médicos', tela: 'Horarios' },
    { icone: 'chatbubbles-outline', titulo: 'SMS enviados', descricao: 'Gateway de SMS (simulado)', tela: 'SmsEnviados' },
    LOCALIZACAO,
  ],
  medico: [
    { icone: 'today-outline', titulo: 'Minha agenda', descricao: 'Próximas consultas por dia', tela: 'AgendaMedico' },
    { icone: 'time-outline', titulo: 'Meus horários', descricao: 'Dias e horas de atendimento', tela: 'Horarios' },
    { icone: 'swap-horizontal-outline', titulo: 'Remarcar consultas', descricao: 'Fora dos seus horários', tela: 'Remarcacoes' },
    { icone: 'people-outline', titulo: 'Meus pacientes', descricao: 'Quem você atende e histórico', tela: 'Pacientes' },
    { icone: 'cash-outline', titulo: 'Valor da consulta', descricao: 'Defina o seu preço', tela: 'ValorConsulta' },
    LOCALIZACAO,
  ],
  paciente: [
    {
      icone: 'calendar-outline',
      titulo: 'Minhas consultas',
      descricao: 'Próximas, pedidos e histórico',
      tela: 'HistoricoConsultas',
    },
    { icone: 'add-circle-outline', titulo: 'Pedir consulta', descricao: 'Escolha médico, dia e hora', tela: 'PedirConsulta' },
    LOCALIZACAO,
  ],
};

// Aviso no topo do menu quando há algo esperando o usuário
const AVISO = {
  medico: { tela: 'Remarcacoes', texto: (n) => `Você precisa remarcar ${n} consulta(s) que ficaram fora dos seus horários.` },
  recepcao: { tela: 'Pedidos', texto: (n) => `${n} pedido(s) de consulta aguardando resposta.` },
};

const contarPendencias = async (perfil) => {
  if (perfil === 'medico') return consultasARemarcar(await listarConsultasMock()).length;
  if (perfil === 'recepcao') return (await listarPedidos()).filter((p) => p.status === 'pendente').length;
  return 0;
};

const MenuScreen = ({ navigation }) => {
  const { getItem } = useStorage();
  const [usuario, setUsuario] = useState(null);
  const [pendencias, setPendencias] = useState(0);

  // Recontado sempre que o menu volta a aparecer (ex.: depois de remarcar)
  useFocusEffect(
    useCallback(() => {
      if (!usuario) return;
      contarPendencias(usuario.perfil)
        .then(setPendencias)
        .catch(() => setPendencias(0));
    }, [usuario]),
  );

  useEffect(() => {
    getItem('usuario').then((texto) => {
      try {
        setUsuario(texto ? JSON.parse(texto) : null);
      } catch {
        setUsuario(null);
      }
    });
  }, []);

  const confirmarSaida = () => {
    alerta('Sair', 'Deseja encerrar a sessão neste aparelho?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Sair',
        style: 'destructive',
        onPress: async () => {
          await logout();
          irParaLogin(navigation);
        },
      },
    ]);
  };

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <Pressable
          onPress={confirmarSaida}
          style={styles.sair}
          accessibilityRole="button"
          accessibilityLabel="Sair da sessão"
        >
          <Ionicons name="log-out-outline" size={20} color={cores.branco} />
          <Text style={styles.sairTexto}>Sair</Text>
        </Pressable>
      ),
    });
  }, [navigation]);

  return (
    <SafeAreaView style={styles.tela} edges={['bottom', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.conteudo}>
        <View style={styles.cabecalho}>
          <Image style={styles.logo} source={Logo} resizeMode="contain" />
          <View style={styles.saudacao}>
            <Text style={styles.ola}>Olá{usuario?.nome ? `, ${usuario.nome}` : ''}!</Text>
            <Text style={styles.subtitulo}>{SUBTITULO[usuario?.perfil] || SUBTITULO.recepcao}</Text>
          </View>
        </View>

        {pendencias > 0 && AVISO[usuario?.perfil] && (
          <Pressable
            onPress={() => navigation.navigate(AVISO[usuario.perfil].tela)}
            style={styles.aviso}
            accessibilityRole="button"
          >
            <Ionicons name="alert-circle" size={22} color={cores.alerta} />
            <Text style={styles.avisoTexto}>{AVISO[usuario.perfil].texto(pendencias)}</Text>
            <Ionicons name="chevron-forward" size={20} color={cores.alerta} />
          </Pressable>
        )}

        <Text style={styles.secao}>Escolha qual seção deseja iniciar.</Text>
        <View style={styles.grid}>
          {usuario &&
            (MENU[usuario.perfil] || MENU.recepcao).map((item) => (
              <BotaoMenu
                key={item.titulo}
                icone={item.icone}
                titulo={item.titulo}
                descricao={item.descricao}
                onPress={() => navigation.navigate(item.tela, item.params)}
              />
            ))}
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
  aviso: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.sm,
    backgroundColor: cores.alertaClaro,
    borderRadius: raio.lg,
    padding: espaco.lg,
  },
  avisoTexto: { flex: 1, color: cores.alerta, fontWeight: '700', fontSize: fonte.normal },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: espaco.md },
  sair: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.xs,
    paddingHorizontal: espaco.lg,
    minHeight: 44,
  },
  sairTexto: { color: cores.branco, fontWeight: '700', fontSize: fonte.normal },
});

export default MenuScreen;
