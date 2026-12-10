import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import LoginScreen from './src/screens/Login/LoginScreen';
import MenuScreen from './src/screens/Menu/MenuScreen';
import Medico from './src/screens/Medico/Medico';
import CadastroEdicaoMedicoScreen from './src/screens/Medico/CadastroEdicaoMedicoScreen';
import Paciente from './src/screens/Paciente/Paciente';
import CadastroEdicaoPacienteScreen from './src/screens/Paciente/CadastroEdicaoPacienteScreen';
import Consulta from './src/screens/Consulta/Consulta';
import CadastroEdicaoConsultaScreen from './src/screens/Consulta/CadastroEdicaoConsultaScreen';
import LocalizacaoScreen from './src/screens/Localizacao/LocalizacaoScreen';
import EspecialidadesScreen from './src/screens/Especialidade/EspecialidadesScreen';
import HorariosScreen from './src/screens/Horario/HorariosScreen';
import AgendaMedicoScreen from './src/screens/Agenda/AgendaMedicoScreen';
import HistoricoConsultasScreen from './src/screens/Historico/HistoricoConsultasScreen';
import ValorConsultaScreen from './src/screens/Medico/ValorConsultaScreen';
import PedirConsultaScreen from './src/screens/Pedido/PedirConsultaScreen';
import PedidosScreen from './src/screens/Pedido/PedidosScreen';
import RemarcacoesScreen from './src/screens/Remarcacao/RemarcacoesScreen';
import RemarcarConsultaScreen from './src/screens/Remarcacao/RemarcarConsultaScreen';
import SmsEnviadosScreen from './src/screens/Sms/SmsEnviadosScreen';
import { cores } from './src/theme';
import Splash from './src/screens/Splash/Splash';

const Stack = createStackNavigator();

// Cabeçalho padrão de todas as telas (cor do tema, título em branco).
const opcoesPadrao = {
  headerStyle: { backgroundColor: cores.primaria },
  headerTintColor: cores.branco,
  headerTitleStyle: { fontWeight: '700' },
  // flex: 1 prende a tela à altura da janela no navegador; sem ele o card
  // cresce com o conteúdo e o rodapé dos formulários some abaixo da tela.
  cardStyle: { flex: 1, backgroundColor: cores.fundo },
};

function App() {
  return (
    // SafeAreaProvider informa às telas o tamanho das barras do sistema
    // (no SDK 58 o app sempre desenha atrás delas — edge-to-edge obrigatório).
    <SafeAreaProvider>
      <StatusBar style="light" />
      <NavigationContainer>
        <Stack.Navigator initialRouteName="Splash" screenOptions={opcoesPadrao}>
          <Stack.Screen name="Splash" component={Splash} options={{ headerShown: false }} />
          <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
          <Stack.Screen name="Menu" component={MenuScreen} options={{ title: 'HealthPlanner' }} />

          <Stack.Screen name="Medicos" component={Medico} options={{ title: 'Médico(a)s' }} />
          <Stack.Screen name="MedicoForm" component={CadastroEdicaoMedicoScreen} options={{ title: 'Gerenciar Médico' }} />

          <Stack.Screen name="Pacientes" component={Paciente} options={{ title: 'Pacientes' }} />
          <Stack.Screen name="PacienteForm" component={CadastroEdicaoPacienteScreen} options={{ title: 'Gerenciar Paciente' }} />

          <Stack.Screen name="Consultas" component={Consulta} options={{ title: 'Consultas' }} />
          <Stack.Screen name="ConsultaForm" component={CadastroEdicaoConsultaScreen} options={{ title: 'Agendar Consulta' }} />

          <Stack.Screen name="AgendaMedico" component={AgendaMedicoScreen} options={{ title: 'Agenda do médico' }} />

          <Stack.Screen name="Especialidades" component={EspecialidadesScreen} options={{ title: 'Especialidades' }} />
          <Stack.Screen name="Horarios" component={HorariosScreen} options={{ title: 'Horários de atendimento' }} />

          <Stack.Screen name="Localizacao" component={LocalizacaoScreen} options={{ title: 'Localização' }} />

          <Stack.Screen name="HistoricoConsultas" component={HistoricoConsultasScreen} options={{ title: 'Minhas consultas' }} />
          <Stack.Screen name="ValorConsulta" component={ValorConsultaScreen} options={{ title: 'Valor da consulta' }} />
          <Stack.Screen name="Remarcacoes" component={RemarcacoesScreen} options={{ title: 'Remarcar consultas' }} />
          <Stack.Screen name="RemarcarConsulta" component={RemarcarConsultaScreen} options={{ title: 'Novo horário' }} />
          <Stack.Screen name="PedirConsulta" component={PedirConsultaScreen} options={{ title: 'Pedir consulta' }} />
          <Stack.Screen name="SmsEnviados" component={SmsEnviadosScreen} options={{ title: 'SMS enviados' }} />
          <Stack.Screen name="Pedidos" component={PedidosScreen} options={{ title: 'Pedidos de consulta' }} />
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}

export default App;
