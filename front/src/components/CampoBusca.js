import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, TextInput, View } from 'react-native';
import { cores, espaco, fonte, raio } from '../theme';

const CampoBusca = ({ value, onChangeText, placeholder }) => (
  <View style={styles.caixa}>
    <Ionicons name="search" size={18} color={cores.textoSuave} />
    <TextInput
      style={styles.input}
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor="#9AA5B1"
      autoCorrect={false}
      accessibilityLabel={placeholder}
    />
    {!!value && (
      <Ionicons
        name="close-circle"
        size={18}
        color={cores.textoSuave}
        onPress={() => onChangeText('')}
        accessibilityLabel="Limpar busca"
      />
    )}
  </View>
);

const styles = StyleSheet.create({
  caixa: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.sm,
    backgroundColor: cores.superficie,
    borderRadius: raio.md,
    borderWidth: 1,
    borderColor: cores.borda,
    paddingHorizontal: espaco.md,
    marginBottom: espaco.md,
  },
  input: { flex: 1, minHeight: 44, fontSize: fonte.normal, color: cores.texto },
});

export default CampoBusca;
