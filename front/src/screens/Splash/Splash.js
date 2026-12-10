import React, { useEffect } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { lerToken } from '../../services/cofre';
import { useStorage } from '../../hooks/useStorage';
import { cores, fonte } from '../../theme';

const Logo = require('../../../assets/logo.png');

const Splash = ({ navigation }) => {
  useEffect(() => {
    let ativo = true;

    const abrirAplicativo = async () => {
      await new Promise((resolve) => setTimeout(resolve, 1200));
      if (!ativo) return;

      const token = await lerToken();
      const { getItem } = useStorage();
      const usuario = await getItem('usuario');
      navigation.replace(token && usuario ? 'Menu' : 'Login');
    };

    abrirAplicativo();
    return () => {
      ativo = false;
    };
  }, [navigation]);

  return (
    <View style={styles.container}>
      <Image style={styles.logo} source={Logo} resizeMode="contain" />
      <Text style={styles.texto}>Carregando HealthPlanner...</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: cores.fundo,
  },
  logo: {
    width: 180,
    height: 180,
  },
  texto: {
    marginTop: 16,
    color: cores.textoSuave,
    fontSize: fonte.normal,
  },
});

export default Splash;