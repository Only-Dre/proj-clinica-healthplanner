import { Pressable, StyleSheet, Text, View } from 'react-native';
import { cores, espaco, fonte, raio } from '../theme';

// Grade de horários para tocar, no lugar de digitar HH:MM.
// opcoes: [{ hora: '08:00', desabilitado: bool }]
const SeletorHora = ({ opcoes, valor, onChange }) => (
  <View style={styles.grade}>
    {opcoes.map(({ hora, desabilitado }) => {
      const ativo = hora === valor;
      return (
        <Pressable
          key={hora}
          onPress={() => onChange(hora)}
          disabled={desabilitado}
          accessibilityRole="button"
          accessibilityState={{ selected: ativo, disabled: desabilitado }}
          accessibilityLabel={desabilitado ? `${hora}, indisponível` : hora}
          style={[styles.chip, ativo && styles.chipAtivo, desabilitado && styles.chipDesabilitado]}
        >
          <Text style={[styles.texto, ativo && styles.textoAtivo, desabilitado && styles.textoDesabilitado]}>
            {hora}
          </Text>
        </Pressable>
      );
    })}
  </View>
);

const styles = StyleSheet.create({
  grade: { flexDirection: 'row', flexWrap: 'wrap', gap: espaco.sm, marginBottom: espaco.md },
  chip: {
    minWidth: 72,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: raio.md,
    borderWidth: 1.5,
    borderColor: cores.borda,
    backgroundColor: cores.superficie,
  },
  chipAtivo: { backgroundColor: cores.primaria, borderColor: cores.primaria },
  chipDesabilitado: { backgroundColor: cores.desabilitado, borderColor: cores.desabilitado },
  texto: { fontSize: fonte.normal, fontWeight: '600', color: cores.texto },
  textoAtivo: { color: cores.branco },
  textoDesabilitado: { color: cores.textoDesabilitado, textDecorationLine: 'line-through' },
});

export default SeletorHora;
