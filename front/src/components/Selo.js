import { StyleSheet, Text } from 'react-native';
import { cores, espaco, raio } from '../theme';

// Selo colorido com a situação de uma consulta ou de um pedido
// (rótulos de situacaoConsulta/situacaoPedido em utils/agenda.js).
const TONS = {
  Agendada: [cores.primariaClara, cores.primariaEscura],
  Realizada: [cores.sucessoClaro, cores.sucesso],
  Cancelada: [cores.perigoClaro, cores.perigo],
  'A remarcar': [cores.alertaClaro, cores.alerta],
  'Aguardando recepção': [cores.alertaClaro, cores.alerta],
  Aceito: [cores.sucessoClaro, cores.sucesso],
  Recusado: [cores.perigoClaro, cores.perigo],
  Desistiu: [cores.desabilitado, cores.textoSuave],
};

const Selo = ({ texto }) => {
  const [fundo, cor] = TONS[texto] || TONS.Desistiu;
  return <Text style={[styles.selo, { backgroundColor: fundo, color: cor }]}>{texto}</Text>;
};

const styles = StyleSheet.create({
  selo: {
    fontSize: 12,
    fontWeight: '700',
    paddingHorizontal: espaco.sm,
    paddingVertical: 2,
    borderRadius: raio.total,
    overflow: 'hidden',
  },
});

export default Selo;
