import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { cores, espaco, fonte, raio, sombra } from '../theme';

// Cartão do menu principal: ícone, título e uma linha de descrição.
// Ocupa metade da largura do grid (o MenuScreen usa flexWrap).
const BotaoMenu = ({ icone, titulo, descricao, onPress }) => (
  <Pressable
    onPress={onPress}
    accessibilityRole="button"
    accessibilityLabel={titulo}
    style={({ pressed }) => [styles.cartao, pressed && styles.pressionado]}
  >
    <View style={styles.icone}>
      <Ionicons name={icone} size={26} color={cores.primaria} />
    </View>
    <Text style={styles.titulo}>{titulo}</Text>
    {!!descricao && <Text style={styles.descricao}>{descricao}</Text>}
  </Pressable>
);

const styles = StyleSheet.create({
  cartao: {
    flexBasis: '47%',
    flexGrow: 1,
    minHeight: 140,
    backgroundColor: cores.superficie,
    borderRadius: raio.lg,
    padding: espaco.lg,
    gap: espaco.sm,
    ...sombra,
  },
  pressionado: { opacity: 0.85, transform: [{ scale: 0.98 }] },
  icone: {
    width: 48,
    height: 48,
    borderRadius: raio.md,
    backgroundColor: cores.primariaClara,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titulo: { fontSize: fonte.media, fontWeight: '700', color: cores.texto },
  descricao: { fontSize: fonte.pequena, color: cores.textoSuave },
});

export default BotaoMenu;
