import { StyleSheet, View } from 'react-native';
import { CLINICA } from '../config/clinica';
import { cores, raio } from '../theme';

// react-native-maps não roda no navegador: aqui o mapa é o embed do OpenStreetMap.
const d = 0.01;
const bbox = [CLINICA.longitude - d, CLINICA.latitude - d, CLINICA.longitude + d, CLINICA.latitude + d].join(',');
const src = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${CLINICA.latitude},${CLINICA.longitude}`;

const MapaClinica = () => (
  <View style={styles.moldura}>
    <iframe
      title="Mapa com a localização da clínica"
      src={src}
      style={{ border: 0, width: '100%', height: '100%' }}
      loading="lazy"
    />
  </View>
);

const styles = StyleSheet.create({
  moldura: {
    height: 240,
    borderRadius: raio.lg,
    overflow: 'hidden',
    backgroundColor: cores.primariaClara,
  },
});

export default MapaClinica;
