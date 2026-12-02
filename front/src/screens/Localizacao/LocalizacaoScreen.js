import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Botao from '../../components/Botao';
import { AvisoErro, Carregando } from '../../components/Estados';
import LinhaInfo from '../../components/LinhaInfo';
import MapaClinica from '../../components/MapaClinica';
import { CLINICA, urlRotaClinica } from '../../config/clinica';
import { obterPermissaoEPosicao } from '../../services/localizacao';
import { cores, espaco, fonte, raio, sombra } from '../../theme';

const calcularDistanciaMetros = (latitude, longitude) => {
  const radianos = (graus) => (graus * Math.PI) / 180;
  const diferencaLatitude = radianos(CLINICA.latitude - latitude);
  const diferencaLongitude = radianos(CLINICA.longitude - longitude);
  const a =
    Math.sin(diferencaLatitude / 2) ** 2 +
    Math.cos(radianos(latitude)) *
      Math.cos(radianos(CLINICA.latitude)) *
      Math.sin(diferencaLongitude / 2) ** 2;

  return 2 * 6371000 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const formatarDistancia = (metros) =>
  metros >= 1000
    ? `${(metros / 1000).toFixed(1).replace('.', ',')} km`
    : `${Math.round(metros)} m`;

const LocalizacaoScreen = () => {
  const [carregando, setCarregando] = useState(true);
  const [posicao, setPosicao] = useState(null);
  const [erro, setErro] = useState(null);
  const [podeAbrirAjustes, setPodeAbrirAjustes] = useState(false);

  const buscarPosicao = async () => {
    setCarregando(true);
    setErro(null);
    setPodeAbrirAjustes(false);

    try {
      const resultado = await obterPermissaoEPosicao();
      if (!resultado.concedida) {
        setErro('A permissão de localização foi negada. O endereço de referência permanece disponível.');
        setPodeAbrirAjustes(!resultado.podePerguntarNovamente);
        setPosicao(null);
        return;
      }
      setPosicao(resultado);
    } catch {
      setErro('Não foi possível obter a posição atual. Verifique se o serviço de localização está ativo.');
      setPosicao(null);
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    buscarPosicao();
  }, []);

  const distancia =
    posicao && calcularDistanciaMetros(posicao.latitude, posicao.longitude);
  const minutosCaminhando = distancia
    ? Math.max(1, Math.round((distancia / 1000 / 5) * 60))
    : null;

  return (
    <SafeAreaView style={styles.tela} edges={['bottom', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.conteudo}>
        <View style={styles.cartao}>
          <View style={styles.icone}>
            <Ionicons name="business" size={26} color={cores.primaria} />
          </View>
          <View style={styles.flex}>
            <Text style={styles.titulo}>Localização da clínica</Text>
            <Text style={styles.endereco}>{CLINICA.endereco}</Text>
          </View>
        </View>

        <MapaClinica mostrarUsuario={!!posicao} />
        <Botao
          titulo="Abrir rota no app de mapas"
          icone="navigate"
          onPress={() => Linking.openURL(urlRotaClinica())}
        />

        {carregando && <Carregando texto="Obtendo sua localização..." />}

        {erro && <AvisoErro texto={erro} />}

        {posicao && (
          <View style={styles.cartaoDistancia}>
            <Text style={styles.rotulo}>Você está a</Text>
            <Text style={styles.distancia}>{formatarDistancia(distancia)}</Text>
            <LinhaInfo
              icone="walk-outline"
              texto={`Cerca de ${minutosCaminhando} min a pé (5 km/h).`}
            />
            <LinhaInfo
              icone="navigate-outline"
              texto="Distância em linha reta; o percurso real pode ser diferente."
            />
            <LinhaInfo
              icone="locate-outline"
              texto={
                posicao.precisao == null
                  ? 'Precisão não informada pelo aparelho.'
                  : `Precisão indicada pelo aparelho: ±${Math.round(posicao.precisao)} m`
              }
            />
          </View>
        )}

        {podeAbrirAjustes && (
          <Botao
            titulo="Abrir ajustes do aparelho"
            icone="settings-outline"
            variante="contorno"
            onPress={() => Linking.openSettings()}
          />
        )}

        {!carregando && (
          <Botao titulo="Tentar novamente" icone="refresh" variante="secundario" onPress={buscarPosicao} />
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  conteudo: { flexGrow: 1, padding: espaco.lg, gap: espaco.lg },
  flex: { flex: 1 },
  cartao: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.md,
    backgroundColor: cores.superficie,
    borderRadius: raio.lg,
    padding: espaco.lg,
    ...sombra,
  },
  icone: {
    width: 48,
    height: 48,
    borderRadius: raio.md,
    backgroundColor: cores.primariaClara,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titulo: { fontSize: fonte.media, fontWeight: '700', color: cores.texto },
  endereco: { fontSize: fonte.pequena, color: cores.textoSuave, marginTop: 2 },
  cartaoDistancia: {
    gap: espaco.sm,
    padding: espaco.xl,
    backgroundColor: cores.superficie,
    borderRadius: raio.lg,
    ...sombra,
  },
  rotulo: { fontSize: fonte.normal, color: cores.textoSuave },
  distancia: { color: cores.primaria, fontSize: 40, fontWeight: '800', marginBottom: espaco.sm },
});

export default LocalizacaoScreen;
