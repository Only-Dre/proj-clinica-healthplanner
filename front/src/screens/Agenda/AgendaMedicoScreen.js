// Agenda do médico: horários de atendimento da semana e próximas consultas.
// Quem entra com perfil "medico" vê a própria agenda (pelo medicoId do login;
// e-mail como reserva); a recepção escolhe o médico. Canceladas não aparecem.
import { Picker } from '@react-native-picker/picker';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import { SectionList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AvisoErro, Carregando, ListaVazia } from '../../components/Estados';
import { useStorage } from '../../hooks/useStorage';
import { irParaLogin, listarMedicos, listarPacientes, sessaoExpirou } from '../../services/api';
import { listarConsultasMock, listarHorarios } from '../../services/consultas';
import { cores, espaco, fonte, raio, sombra } from '../../theme';
import { agendaDoMedico } from '../../utils/agenda';
import { DIAS } from '../../utils/horarios';

const formatarDia = (iso) => {
  const [ano, mes, dia] = iso.split('-').map(Number);
  const texto = new Date(ano, mes - 1, dia).toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
  });
  return texto.charAt(0).toUpperCase() + texto.slice(1);
};

const AgendaMedicoScreen = ({ navigation }) => {
  const { getItem } = useStorage();
  const [dados, setDados] = useState({ medicos: [], pacientes: [], consultas: [], horarios: [] });
  const [medicoId, setMedicoId] = useState('');
  const [ehMedico, setEhMedico] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  const carregar = async () => {
    setCarregando(true);
    setErro('');
    try {
      const [medicos, pacientes, consultas, horarios, textoUsuario] = await Promise.all([
        listarMedicos(),
        listarPacientes(),
        listarConsultasMock(),
        listarHorarios(),
        getItem('usuario'),
      ]);
      setDados({ medicos, pacientes, consultas, horarios });

      let usuario = null;
      try {
        usuario = JSON.parse(textoUsuario || 'null');
      } catch {}
      const proprio =
        usuario?.perfil === 'medico' &&
        (medicos.find((m) => String(m.id) === String(usuario.medicoId)) ||
          medicos.find((m) => m.email === usuario.email));
      setEhMedico(!!proprio);
      setMedicoId((atual) => (proprio ? String(proprio.id) : atual || String(medicos[0]?.id || '')));
    } catch (e) {
      if (sessaoExpirou(e)) {
        irParaLogin(navigation);
        return;
      }
      setErro(e.message);
    } finally {
      setCarregando(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      carregar();
    }, []),
  );

  if (carregando && dados.medicos.length === 0 && !erro) {
    return <Carregando texto="Carregando agenda..." />;
  }

  const medico = dados.medicos.find((m) => String(m.id) === medicoId);
  const nomePaciente = (id) =>
    dados.pacientes.find((p) => String(p.id) === String(id))?.nome || 'Paciente não informado';
  const atendimento = dados.horarios
    .filter((h) => String(h.medicoId) === medicoId)
    .sort((a, b) => DIAS.indexOf(a.diaSemana) - DIAS.indexOf(b.diaSemana));

  return (
    <SafeAreaView style={styles.tela} edges={['bottom', 'left', 'right']}>
      <SectionList
        sections={agendaDoMedico(dados.consultas, medicoId)}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.lista}
        stickySectionHeadersEnabled={false}
        onRefresh={carregar}
        refreshing={carregando}
        ListHeaderComponent={
          <View style={styles.cabecalho}>
            {!!erro && <AvisoErro texto={erro} />}

            {ehMedico ? (
              <Text style={styles.titulo}>Minha agenda · {medico?.nome}</Text>
            ) : (
              <View style={styles.picker}>
                <Picker
                  selectedValue={medicoId}
                  onValueChange={setMedicoId}
                  style={styles.pickerInterno}
                  accessibilityLabel="Médico"
                >
                  {dados.medicos.map((m) => (
                    <Picker.Item key={m.id} label={m.nome} value={String(m.id)} />
                  ))}
                </Picker>
              </View>
            )}

            <View style={styles.cartao}>
              <Text style={styles.subtitulo}>Atendimento semanal</Text>
              {atendimento.length ? (
                <View style={styles.chips}>
                  {atendimento.map((h) => (
                    <Text key={h.id} style={styles.chip}>
                      {h.diaSemana.replace('-feira', '')} · {h.horaInicio}–{h.horaFim}
                    </Text>
                  ))}
                </View>
              ) : (
                <Text style={styles.suave}>Sem horários cadastrados.</Text>
              )}
            </View>

            <Text style={styles.subtitulo}>Próximas consultas</Text>
          </View>
        }
        renderSectionHeader={({ section }) => (
          <Text style={styles.dia}>{formatarDia(section.title)}</Text>
        )}
        renderItem={({ item }) => (
          <View style={styles.item}>
            <Text style={styles.hora}>{item.hora}</Text>
            <Text style={styles.paciente}>{nomePaciente(item.pacienteId)}</Text>
            {!!item.precisaRemarcar && <Text style={styles.remarcar}>A remarcar</Text>}
          </View>
        )}
        ListEmptyComponent={<ListaVazia icone="calendar-clear-outline" texto="Nenhuma consulta marcada." />}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  lista: { padding: espaco.lg },
  cabecalho: { gap: espaco.md, marginBottom: espaco.sm },
  titulo: { fontSize: fonte.titulo, fontWeight: '700', color: cores.texto },
  picker: {
    borderWidth: 1.5,
    borderColor: cores.borda,
    borderRadius: raio.md,
    backgroundColor: cores.superficie,
    minHeight: 48,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  pickerInterno: { minHeight: 46, borderWidth: 0, backgroundColor: 'transparent', color: cores.texto },
  cartao: {
    backgroundColor: cores.superficie,
    borderRadius: raio.lg,
    padding: espaco.lg,
    gap: espaco.sm,
    ...sombra,
  },
  subtitulo: { fontSize: fonte.media, fontWeight: '700', color: cores.texto },
  suave: { color: cores.textoSuave },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: espaco.sm },
  chip: {
    backgroundColor: cores.primariaClara,
    color: cores.primariaEscura,
    fontWeight: '600',
    fontSize: fonte.pequena,
    paddingHorizontal: espaco.md,
    paddingVertical: espaco.xs + 2,
    borderRadius: raio.total,
    overflow: 'hidden',
  },
  dia: {
    fontSize: fonte.pequena,
    fontWeight: '700',
    color: cores.primariaEscura,
    marginTop: espaco.md,
    marginBottom: espaco.sm,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.lg,
    backgroundColor: cores.superficie,
    borderRadius: raio.md,
    padding: espaco.lg,
    marginBottom: espaco.sm,
    borderLeftWidth: 4,
    borderLeftColor: cores.primaria,
  },
  hora: { fontSize: fonte.media, fontWeight: '800', color: cores.primaria, width: 56 },
  paciente: { flex: 1, fontSize: fonte.normal, color: cores.texto, fontWeight: '600' },
  remarcar: { color: cores.alerta, fontWeight: '700', fontSize: fonte.pequena },
});

export default AgendaMedicoScreen;
