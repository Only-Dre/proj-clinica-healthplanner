// src/screens/MenuScreen.js
import React from 'react';
import { View, Text, Image, StyleSheet, Button, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
// Componente importado (BotaoMenu, de acordo com o princípio de componentes)
import BotaoMenu from '../../components/BotaoMenu'; 

const Logo = require('../../../assets/logo.png')

const IconeMedic = require('../../../assets/usuario-md.png')
const IconePaciente = require('../../../assets/utilizador.png')
const IconeConsulta = require('../../../assets/calendario.png')

const MenuScreen = ({ navigation }) => {
  return (
    // Rolagem: os três botões grandes + localização não cabem em celulares pequenos,
    // e o último ficava escondido atrás da barra de navegação do sistema.
    <SafeAreaView style={styles.tela} edges={['bottom', 'left', 'right']}>
    <ScrollView contentContainerStyle={styles.container}>
      <Image style={styles.logo} source={Logo} />
      <Text style={styles.header}>Gerenciando sua Clínica</Text>
      <View style={styles.btns}>
        <Text>Escolha qual seção deseja iniciar.</Text>
        <BotaoMenu
          icone={IconeMedic}
          titulo="Médico(a)s" 
          onPress={() => navigation.navigate('Medicos')}
        />
     
        <BotaoMenu
          icone={IconePaciente} 
          titulo="Pacientes" 
          onPress={() => navigation.navigate('Pacientes')}
        />
    
      
        <BotaoMenu 
          icone={IconeConsulta}
          titulo="Consultas" 
          onPress={() => navigation.navigate('Consultas')}
        />
        <View style={styles.localizacao}>
          <Button
            title="Localização da clínica"
            onPress={() => navigation.navigate('Localizacao')}
          />
        </View>
      </View>
      {/* A criação de interfaces gráficas da aplicação mobile baseadas em UX é uma capacidade técnica abordada [1] */}
    </ScrollView>
    </SafeAreaView>
  );
};
const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: '#fff' },
  container: {flexGrow:1,flexDirection: 'column',
    justifyContent: 'flex-start', // Começa do topo
    padding: 20, // Aumentei o padding para dar um respiro lateral e no topo
    backgroundColor: '#fff'},
  localizacao: { marginTop: 10 },
  logo: {
    // Definimos a largura em relação ao contêiner
    width:'50%',
    // Altura fixa ou um percentual menor, já que flex:1 foi removido
    height: 100, 
    resizeMode: 'contain',
    alignSelf: 'flex-start', // Alinha a imagem à esquerda ('left' não é valor válido)
    marginBottom: 1, // Espaçamento entre o logo e o header
  },
  header: { fontSize: 12, textAlign: 'left', fontWeight:'bold' },
  btns : {marginTop:24}
});

export default MenuScreen;