import { StyleSheet, Text, TextInput, View } from 'react-native';
import { cores, espaco, fonte, raio } from '../theme';

// Campo com rótulo e mensagem de erro, usado em todos os formulários.
const CampoTexto = ({ label, erro, style, ...props }) => (
  <View style={[styles.grupo, style]}>
    {!!label && <Text style={styles.label}>{label}</Text>}
    <TextInput
      style={[styles.input, !!erro && styles.inputErro]}
      placeholderTextColor="#9AA5B1"
      autoCorrect={false}
      accessibilityLabel={label}
      {...props}
    />
    {!!erro && <Text style={styles.erro}>{erro}</Text>}
  </View>
);

const styles = StyleSheet.create({
  grupo: { marginBottom: espaco.md },
  label: {
    fontSize: fonte.pequena,
    fontWeight: '600',
    color: cores.texto,
    marginBottom: espaco.xs + 2,
  },
  input: {
    minHeight: 48,
    borderWidth: 1.5,
    borderColor: cores.borda,
    borderRadius: raio.md,
    paddingHorizontal: espaco.md,
    fontSize: fonte.normal,
    color: cores.texto,
    backgroundColor: cores.superficie,
  },
  inputErro: { borderColor: cores.perigo, backgroundColor: cores.perigoClaro },
  erro: { fontSize: 12, color: cores.perigo, marginTop: espaco.xs, fontWeight: '500' },
});

export default CampoTexto;
