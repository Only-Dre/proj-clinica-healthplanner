import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { cores, espaco, fonte } from '../theme';
import Botao from './Botao';

// Peças comuns dos formulários (médico, paciente, consulta).

export const TituloSecao = ({ icone, titulo }) => (
  <View style={styles.secao}>
    <Ionicons name={icone} size={18} color={cores.primaria} />
    <Text style={styles.secaoTexto}>{titulo}</Text>
  </View>
);

// Rodapé fixo com Cancelar e Salvar, acima da barra de navegação do sistema.
export const RodapeFormulario = ({ tituloSalvar, onSalvar, onCancelar, salvando, desabilitado }) => {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.rodape, { paddingBottom: espaco.md + insets.bottom }]}>
      <Botao
        titulo="Cancelar"
        variante="contorno"
        onPress={onCancelar}
        disabled={salvando}
        style={styles.cancelar}
      />
      <Botao
        titulo={tituloSalvar}
        icone="checkmark"
        onPress={onSalvar}
        carregando={salvando}
        disabled={desabilitado}
        style={styles.salvar}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  secao: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.sm,
    marginTop: espaco.lg,
    marginBottom: espaco.md,
    paddingBottom: espaco.sm,
    borderBottomWidth: 1,
    borderBottomColor: cores.borda,
  },
  secaoTexto: { fontSize: fonte.normal, fontWeight: '700', color: cores.texto },
  rodape: {
    flexDirection: 'row',
    gap: espaco.md,
    paddingHorizontal: espaco.lg,
    paddingTop: espaco.md,
    backgroundColor: cores.superficie,
    borderTopWidth: 1,
    borderTopColor: cores.borda,
  },
  cancelar: { flex: 1 },
  salvar: { flex: 2 },
});
