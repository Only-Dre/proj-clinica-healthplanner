// O médico logado define o preço da própria consulta (PUT /medicos/{id}/valor-consulta).
// Consultas já marcadas mantêm o valor de quando foram agendadas.
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Botao from '../../components/Botao';
import CampoTexto from '../../components/CampoTexto';
import { AvisoErro, Carregando } from '../../components/Estados';
import { alerta } from '../../utils/alerta';
import {
  definirValorConsulta,
  irParaLogin,
  listarMedicos,
  sessaoExpirou,
  usuarioSalvo,
} from '../../services/api';
import { cores, espaco, fonte, raio, sombra } from '../../theme';
import { formatarMoeda, lerValor } from '../../utils/moeda';

const ValorConsultaScreen = ({ navigation }) => {
  const [medico, setMedico] = useState(null);
  const [texto, setTexto] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const usuario = await usuarioSalvo();
        const proprio = (await listarMedicos()).find((m) => String(m.id) === String(usuario?.medicoId));
        if (!proprio) {
          setErro('Seu login não está ligado a um cadastro de médico. Fale com a recepção.');
          return;
        }
        setMedico(proprio);
        if (proprio.valorConsulta) setTexto(Number(proprio.valorConsulta).toFixed(2).replace('.', ','));
      } catch (e) {
        if (sessaoExpirou(e)) {
          irParaLogin(navigation);
          return;
        }
        setErro(e.message);
      } finally {
        setCarregando(false);
      }
    })();
  }, [navigation]);

  const salvar = async () => {
    const valor = lerValor(texto);
    if (!valor) {
      setErro('Informe um valor maior que zero, por exemplo 250,00.');
      return;
    }
    setErro('');
    setSalvando(true);
    try {
      const atualizado = await definirValorConsulta(medico.id, valor);
      setMedico(atualizado);
      alerta('Valor salvo', `Suas próximas consultas custarão ${formatarMoeda(atualizado.valorConsulta)}.`);
    } catch (e) {
      if (sessaoExpirou(e)) {
        irParaLogin(navigation);
        return;
      }
      setErro(e.message);
    } finally {
      setSalvando(false);
    }
  };

  if (carregando) return <Carregando texto="Carregando seu cadastro..." />;

  return (
    <SafeAreaView style={styles.tela} edges={['bottom', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.conteudo} keyboardShouldPersistTaps="handled">
        {!!erro && <AvisoErro texto={erro} />}
        {medico && (
          <View style={styles.cartao}>
            <Text style={styles.nome}>{medico.nome}</Text>
            <Text style={styles.sub}>{medico.especialidade}</Text>
            <Text style={styles.atual}>Valor atual: {formatarMoeda(medico.valorConsulta)}</Text>

            <CampoTexto
              label="Novo valor da consulta (R$)"
              placeholder="250,00"
              value={texto}
              onChangeText={setTexto}
              keyboardType="decimal-pad"
              editable={!salvando}
              onSubmitEditing={salvar}
            />
            <Botao titulo="Salvar valor" icone="checkmark" onPress={salvar} carregando={salvando} />
            <Text style={styles.ajuda}>
              O novo valor vale para as consultas marcadas a partir de agora. As que já estão
              agendadas mantêm o valor combinado.
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  conteudo: { padding: espaco.lg },
  cartao: { backgroundColor: cores.superficie, borderRadius: raio.lg, padding: espaco.xl, gap: espaco.sm, ...sombra },
  nome: { fontSize: fonte.titulo, fontWeight: '700', color: cores.texto },
  sub: { fontSize: fonte.normal, color: cores.textoSuave },
  atual: { fontSize: fonte.media, fontWeight: '700', color: cores.primariaEscura, marginVertical: espaco.md },
  ajuda: { fontSize: fonte.pequena, color: cores.textoSuave, marginTop: espaco.md },
});

export default ValorConsultaScreen;
