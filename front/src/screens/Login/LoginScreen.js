import { useEffect, useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Botao from '../../components/Botao';
import CampoTexto from '../../components/CampoTexto';
import { alerta } from '../../utils/alerta';
import { useStorage } from '../../hooks/useStorage';
import { login } from '../../services/api';
import { autenticarComBiometria, verificarBiometria } from '../../services/biometria';
import { lerToken, salvarToken } from '../../services/cofre';
import { cores, espaco, fonte, raio, sombra } from '../../theme';

const Logo = require('../../../assets/logo.png');

// Usuários de teste criados pela API (back/.../config/DadosIniciais.java).
const CONTAS_TESTE = [
  { titulo: 'Recepção', icone: 'business-outline', email: 'recepcao@clinica.com', senha: 'clinica123' },
  { titulo: 'Médico', icone: 'medkit-outline', email: 'joao@clinica.com', senha: 'medico123' },
  { titulo: 'Paciente', icone: 'person-outline', email: 'lucas@exemplo.com', senha: 'paciente123' },
];

const LoginScreen = ({ navigation }) => {
  const [email, setEmail] = useState('recepcao@clinica.com');
  const [senha, setSenha] = useState('clinica123');
  const [carregando, setCarregando] = useState(false);
  const [estadoBiometria, setEstadoBiometria] = useState(null);
  const { getItem, setItem } = useStorage();

  useEffect(() => {
    let ativo = true;
    const conferirBiometria = async () => {
      const token = await lerToken();
      if (!ativo || !token) return;

      const situacao = await verificarBiometria();
      if (ativo) setEstadoBiometria(situacao.disponivel ? 'disponivel' : situacao.motivo);
    };

    conferirBiometria();
    return () => {
      ativo = false;
    };
  }, []);

  const handleLogin = () => entrar(email, senha);

  const entrar = async (emailLogin, senhaLogin) => {
    setCarregando(true);
    try {
      // Erros já vêm com mensagem apropriada:
      // 401 -> "E-mail ou senha inválidos."
      // sem rede -> "Não foi possível conectar ao servidor."
      const dados = await login(emailLogin, senhaLogin);
      await salvarToken(dados.token);
      // { id, nome, email, perfil, medicoId, pacienteId }
      await setItem('usuario', JSON.stringify(dados.usuario));

      // Após o primeiro login por senha, oferece a biometria imediatamente.
      // Nas próximas entradas ela já poderá aparecer diretamente no botão.
      const ofereceu = await oferecerBiometriaAposLogin();
      if (!ofereceu) navigation.replace('Menu');
    } catch (e) {
      alerta('Erro', e.message);
    } finally {
      setCarregando(false);
    }
  };

  const handleLoginBiometrico = async () => {
    setCarregando(true);
    try {
      const resultado = await autenticarComBiometria();
      if (!resultado.ok) {
        // Cancelar é a saída por senha: o formulário continua na tela.
        if (!resultado.cancelado) {
          alerta('Biometria não concluída', 'Tente novamente ou entre com e-mail e senha.');
        }
        return;
      }

      const token = await lerToken();
      if (!token) {
        setEstadoBiometria(null);
        alerta('Sessão indisponível', 'Entre com e-mail e senha para iniciar uma nova sessão.');
        return;
      }

      navigation.replace('Menu');
    } catch {
      alerta('Erro', 'Não foi possível desbloquear a sessão. Entre com e-mail e senha.');
    } finally {
      setCarregando(false);
    }
  };

  const oferecerBiometriaAposLogin = async () => {
    if (Platform.OS === 'web') return false;

    const oferecida = await getItem('biometriaOferecida');
    const situacao = await verificarBiometria();
    if (!situacao.disponivel) {
      setEstadoBiometria(situacao.motivo);
      return false;
    }

    setEstadoBiometria('disponivel');
    if (oferecida === 'sim') return false;

    await setItem('biometriaOferecida', 'sim');
    alerta('Usar biometria?', 'Deseja usar sua digital ou reconhecimento facial para desbloquear esta sessão no próximo acesso?', [
      {
        text: 'Agora não',
        style: 'cancel',
        onPress: () => navigation.replace('Menu'),
      },
      {
        text: 'Usar agora',
        onPress: async () => {
          const resultado = await autenticarComBiometria();
          if (!resultado.ok && !resultado.cancelado) {
            alerta('Biometria não concluída', 'Você pode tentar novamente na próxima tela de login.');
          }
          navigation.replace('Menu');
        },
      },
    ]);
    return true;
  };

  return (
    <SafeAreaView style={styles.tela} edges={['top', 'bottom', 'left', 'right']}>
      <KeyboardAvoidingView
        style={styles.tela}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.conteudo} keyboardShouldPersistTaps="handled">
          <View style={styles.marca}>
            <Image source={Logo} style={styles.logo} resizeMode="contain" />
            <Text style={styles.titulo}>Health Planner</Text>
            <Text style={styles.slogan}>Agendamento da sua clínica na palma da mão</Text>
          </View>

          <View style={styles.cartao}>
            {estadoBiometria === 'disponivel' && (
              <View style={styles.biometria}>
                <Botao
                  titulo="Entrar com biometria"
                  icone="finger-print"
                  variante="secundario"
                  onPress={handleLoginBiometrico}
                  disabled={carregando}
                />
                <Text style={styles.info}>
                  A biometria desbloqueia a sessão salva; ela não autentica na API.
                </Text>
              </View>
            )}

            {estadoBiometria && estadoBiometria !== 'disponivel' && (
              <Text style={styles.info}>{estadoBiometria}</Text>
            )}

            <Text style={styles.subtitulo}>Acesse sua conta</Text>
            <CampoTexto
              label="E-mail"
              placeholder="E-mail"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              editable={!carregando}
            />
            <CampoTexto
              label="Senha"
              placeholder="Senha"
              value={senha}
              onChangeText={setSenha}
              secureTextEntry
              editable={!carregando}
              onSubmitEditing={handleLogin}
            />

            <Botao
              titulo="Entrar com e-mail e senha"
              icone="log-in-outline"
              onPress={handleLogin}
              carregando={carregando}
            />
          </View>

          {__DEV__ && (
            <View style={styles.cartaoTeste}>
              <Text style={styles.tituloTeste}>Acesso rápido · somente para testes</Text>
              <View style={styles.linhaTeste}>
                {CONTAS_TESTE.map((conta) => (
                  <Botao
                    key={conta.email}
                    titulo={conta.titulo}
                    icone={conta.icone}
                    variante="contorno"
                    compacto
                    disabled={carregando}
                    onPress={() => entrar(conta.email, conta.senha)}
                    style={styles.botaoTeste}
                  />
                ))}
              </View>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  conteudo: { flexGrow: 1, justifyContent: 'center', padding: espaco.xl, gap: espaco.xl },
  marca: { alignItems: 'center', gap: espaco.xs },
  logo: { width: 96, height: 96, marginBottom: espaco.sm },
  titulo: { fontSize: fonte.destaque, fontWeight: '800', color: cores.primariaEscura },
  slogan: { fontSize: fonte.normal, color: cores.textoSuave, textAlign: 'center' },
  cartao: {
    backgroundColor: cores.superficie,
    borderRadius: raio.lg,
    padding: espaco.xl,
    ...sombra,
  },
  subtitulo: {
    fontSize: fonte.media,
    fontWeight: '700',
    color: cores.texto,
    marginBottom: espaco.lg,
  },
  biometria: { marginBottom: espaco.lg },
  info: {
    color: cores.textoSuave,
    fontSize: fonte.pequena,
    textAlign: 'center',
    marginTop: espaco.sm,
    marginBottom: espaco.md,
  },
  cartaoTeste: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: cores.borda,
    borderRadius: raio.lg,
    padding: espaco.lg,
    gap: espaco.md,
  },
  tituloTeste: { fontSize: fonte.pequena, color: cores.textoSuave, textAlign: 'center', fontWeight: '600' },
  linhaTeste: { flexDirection: 'row', flexWrap: 'wrap', gap: espaco.sm },
  botaoTeste: { flexGrow: 1, flexBasis: 96, paddingHorizontal: espaco.sm },
});

export default LoginScreen;
