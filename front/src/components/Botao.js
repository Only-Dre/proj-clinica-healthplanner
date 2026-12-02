import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { cores, espaco, fonte, raio } from '../theme';

const VARIANTES = {
  primario: { fundo: cores.primaria, texto: cores.branco, borda: cores.primaria },
  secundario: { fundo: cores.primariaClara, texto: cores.primariaEscura, borda: cores.primariaClara },
  perigo: { fundo: cores.perigo, texto: cores.branco, borda: cores.perigo },
  contorno: { fundo: 'transparent', texto: cores.primaria, borda: cores.primaria },
  texto: { fundo: 'transparent', texto: cores.primaria, borda: 'transparent' },
};

// Botão único do app: mesma altura mínima (48, área de toque recomendada),
// estados de carregando/desabilitado e ícone opcional do Ionicons.
const Botao = ({
  titulo,
  onPress,
  variante = 'primario',
  icone,
  carregando = false,
  disabled = false,
  compacto = false,
  style,
}) => {
  const v = VARIANTES[variante];
  const inativo = disabled || carregando;

  return (
    <Pressable
      onPress={onPress}
      disabled={inativo}
      accessibilityRole="button"
      accessibilityState={{ disabled: inativo, busy: carregando }}
      style={({ pressed }) => [
        styles.base,
        compacto && styles.compacto,
        { backgroundColor: v.fundo, borderColor: v.borda },
        pressed && styles.pressionado,
        inativo && styles.inativo,
        style,
      ]}
    >
      {carregando ? (
        <ActivityIndicator color={v.texto} />
      ) : (
        icone && <Ionicons name={icone} size={compacto ? 16 : 18} color={v.texto} />
      )}
      <Text style={[styles.texto, compacto && styles.textoCompacto, { color: v.texto }]}>
        {titulo}
      </Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  base: {
    minHeight: 48,
    paddingHorizontal: espaco.lg,
    borderRadius: raio.md,
    borderWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: espaco.sm,
  },
  compacto: {
    minHeight: 38,
    paddingHorizontal: espaco.md,
    borderRadius: raio.sm,
  },
  pressionado: { opacity: 0.8 },
  inativo: { opacity: 0.5 },
  texto: { fontSize: fonte.normal, fontWeight: '700' },
  textoCompacto: { fontSize: fonte.pequena },
});

export default Botao;
