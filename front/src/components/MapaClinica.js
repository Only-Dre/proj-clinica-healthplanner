import { StyleSheet, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { CLINICA } from '../config/clinica';
import { cores, raio } from '../theme';

// Mapa nativo (Google Maps no Android, Apple Maps no iOS) com a clínica marcada.
// No navegador o Metro usa MapaClinica.web.js no lugar deste arquivo.
const MapaClinica = ({ mostrarUsuario }) => (
  <View style={styles.moldura}>
    <MapView
      style={StyleSheet.absoluteFill}
      initialRegion={{
        latitude: CLINICA.latitude,
        longitude: CLINICA.longitude,
        latitudeDelta: 0.02,
        longitudeDelta: 0.02,
      }}
      showsUserLocation={mostrarUsuario}
      accessibilityLabel="Mapa com a localização da clínica"
    >
      <Marker
        coordinate={{ latitude: CLINICA.latitude, longitude: CLINICA.longitude }}
        title={CLINICA.nome}
        description={CLINICA.endereco}
        pinColor={cores.primaria}
      />
    </MapView>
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
