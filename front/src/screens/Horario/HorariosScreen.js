// Horários de atendimento de cada médico: listar, cadastrar, editar e excluir.
// Médicos e horários vêm da API (porta 3002).
// Recepção: todos os médicos. Médico ("Meus horários"): só os dele. Mudar um
// horário pode deixar consultas fora do atendimento; a tela avisa e leva o
// médico para remarcá-las.
import { Picker } from '@react-native-picker/picker';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useLayoutEffect, useState } from 'react';
import { SectionList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Botao from '../../components/Botao';
import { AvisoErro, Carregando, ListaVazia } from '../../components/Estados';
import { alerta } from '../../utils/alerta';
import { irParaLogin, listarMedicos, sessaoExpirou, usuarioSalvo } from '../../services/api';
import {
  excluirHorario,
  listarConsultasMock,
  listarHorarios,
  salvarHorario,
} from '../../services/consultas';
import { consultasARemarcar } from '../../utils/agenda';
import { cores, espaco, fonte, raio, sombra } from '../../theme';
import { comValorAtual, gerarHorarios } from '../../utils/datas';
import { DIAS, validarHorario } from '../../utils/horarios';

// Opções de início/fim, de meia em meia hora.
const HORAS = gerarHorarios('06:00', '22:00', 30);

const vazio = (medicoId = '') => ({
  medicoId,
  diaSemana: DIAS[0],
  horaInicio: '08:00',
  horaFim: '12:00',
});

const HorariosScreen = ({ navigation }) => {
  const [medicos, setMedicos] = useState([]);
  const [horarios, setHorarios] = useState([]);
  const [form, setForm] = useState(vazio());
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  const [ehMedico, setEhMedico] = useState(false);

  useLayoutEffect(() => {
    if (ehMedico) navigation.setOptions({ title: 'Meus horários' });
  }, [navigation, ehMedico]);

  const carregar = async () => {
    setCarregando(true);
    setErro('');
    try {
      const [todos, listaHorarios, usuario] = await Promise.all([
        listarMedicos(),
        listarHorarios(),
        usuarioSalvo(),
      ]);
      const medico = usuario?.perfil === 'medico';
      // O médico só vê e altera os próprios horários (a API também confere)
      const listaMedicos = medico ? todos.filter((m) => String(m.id) === String(usuario.medicoId)) : todos;
      setEhMedico(medico);
      setMedicos(listaMedicos);
      setHorarios(listaHorarios);
      setForm((f) => (f.medicoId ? f : vazio(String(listaMedicos[0]?.id || ''))));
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

  const alterar = (campo) => (valor) => setForm((f) => ({ ...f, [campo]: valor }));

  const salvar = async () => {
    const problema = validarHorario(form, horarios);
    if (problema) {
      setErro(problema);
      return;
    }
    setSalvando(true);
    setErro('');
    try {
      await salvarHorario({ ...form, medicoId: Number(form.medicoId) });
      setForm(vazio(form.medicoId));
      await carregar();
      await avisarRemarcacoes(form.medicoId);
    } catch (e) {
      setErro(e.message);
    } finally {
      setSalvando(false);
    }
  };

  // A API marca as consultas que ficaram fora do novo atendimento; o médico
  // precisa remarcá-las.
  const avisarRemarcacoes = async (medicoId) => {
    try {
      const pendentes = consultasARemarcar(await listarConsultasMock()).filter(
        (c) => String(c.medicoId) === String(medicoId),
      );
      if (pendentes.length === 0) return;
      const texto = `${pendentes.length} consulta(s) ficaram fora dos horários de atendimento e precisam ser remarcadas.`;
      if (ehMedico) {
        alerta('Remarque as consultas', texto, [
          { text: 'Depois', style: 'cancel' },
          { text: 'Remarcar agora', onPress: () => navigation.navigate('Remarcacoes') },
        ]);
      } else {
        alerta('Consultas a remarcar', `${texto} O médico vê o aviso ao entrar no app.`);
      }
    } catch {
      // O aviso é só uma conveniência; a lista de remarcações continua no menu do médico
    }
  };

  const confirmarExclusao = (horario) => {
    alerta('Excluir horário', `Excluir ${horario.diaSemana}, ${horario.horaInicio}–${horario.horaFim}?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: async () => {
          try {
            await excluirHorario(horario.id);
            if (form.id === horario.id) setForm(vazio(form.medicoId));
            await carregar();
            await avisarRemarcacoes(horario.medicoId);
          } catch (e) {
            alerta('Não foi possível excluir', e.message);
          }
        },
      },
    ]);
  };

  // Um bloco por médico, com os dias na ordem da semana.
  const secoes = medicos
    .map((medico) => ({
      title: medico.nome,
      data: horarios
        .filter((h) => String(h.medicoId) === String(medico.id))
        .sort(
          (a, b) =>
            DIAS.indexOf(a.diaSemana) - DIAS.indexOf(b.diaSemana) ||
            a.horaInicio.localeCompare(b.horaInicio),
        ),
    }))
    .filter((s) => s.data.length > 0);

  if (carregando && medicos.length === 0 && !erro) {
    return <Carregando texto="Carregando horários..." />;
  }

  return (
    <SafeAreaView style={styles.tela} edges={['bottom', 'left', 'right']}>
      <SectionList
        sections={secoes}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.lista}
        stickySectionHeadersEnabled={false}
        onRefresh={carregar}
        refreshing={carregando}
        ListHeaderComponent={
          <View style={styles.cartao}>
            <Text style={styles.titulo}>{form.id ? 'Editar horário' : 'Novo horário'}</Text>

            {ehMedico ? (
              <Text style={styles.ajudaMedico}>
                {medicos.length
                  ? 'Ao mudar ou excluir um horário, as consultas que ficarem fora dele precisam ser remarcadas por você.'
                  : 'Seu login não está ligado a um cadastro de médico. Fale com a recepção.'}
              </Text>
            ) : (
              <>
                <Text style={styles.label}>Médico(a)</Text>
                <View style={styles.picker}>
                  <Picker
                    selectedValue={String(form.medicoId)}
                    onValueChange={alterar('medicoId')}
                    style={styles.pickerInterno}
                  >
                    {medicos.map((m) => (
                      <Picker.Item key={m.id} label={m.nome} value={String(m.id)} />
                    ))}
                  </Picker>
                </View>
              </>
            )}

            <Text style={styles.label}>Dia da semana</Text>
            <View style={styles.picker}>
              <Picker
                selectedValue={form.diaSemana}
                onValueChange={alterar('diaSemana')}
                style={styles.pickerInterno}
              >
                {DIAS.map((d) => (
                  <Picker.Item key={d} label={d} value={d} />
                ))}
              </Picker>
            </View>

            <View style={styles.linha}>
              {[
                ['horaInicio', 'Início'],
                ['horaFim', 'Fim'],
              ].map(([campo, rotulo]) => (
                <View key={campo} style={styles.flex}>
                  <Text style={styles.label}>{rotulo}</Text>
                  <View style={styles.picker}>
                    <Picker
                      selectedValue={form[campo]}
                      onValueChange={alterar(campo)}
                      style={styles.pickerInterno}
                      accessibilityLabel={rotulo}
                    >
                      {comValorAtual(HORAS, form[campo]).map((h) => (
                        <Picker.Item key={h} label={h} value={h} />
                      ))}
                    </Picker>
                  </View>
                </View>
              ))}
            </View>

            {!!erro && <AvisoErro texto={erro} />}

            <View style={styles.linha}>
              {!!form.id && (
                <Botao
                  titulo="Cancelar"
                  variante="contorno"
                  onPress={() => setForm(vazio(form.medicoId))}
                  style={styles.flex}
                />
              )}
              <Botao
                titulo={form.id ? 'Salvar alteração' : 'Adicionar horário'}
                icone={form.id ? 'checkmark' : 'add'}
                onPress={salvar}
                carregando={salvando}
                disabled={medicos.length === 0}
                style={styles.flex}
              />
            </View>
          </View>
        }
        renderSectionHeader={({ section }) => <Text style={styles.secao}>{section.title}</Text>}
        ListEmptyComponent={<ListaVazia icone="time-outline" texto="Nenhum horário cadastrado." />}
        renderItem={({ item }) => (
          <View style={styles.item}>
            <View style={styles.flex}>
              <Text style={styles.dia}>{item.diaSemana}</Text>
              <Text style={styles.horas}>
                {item.horaInicio} – {item.horaFim}
              </Text>
            </View>
            <Botao
              titulo="Editar"
              variante="texto"
              compacto
              onPress={() => {
                setForm({ ...item, medicoId: String(item.medicoId) });
                setErro('');
              }}
            />
            <Botao titulo="Excluir" variante="texto" compacto onPress={() => confirmarExclusao(item)} />
          </View>
        )}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  lista: { padding: espaco.lg },
  cartao: {
    backgroundColor: cores.superficie,
    borderRadius: raio.lg,
    padding: espaco.lg,
    marginBottom: espaco.md,
    ...sombra,
  },
  titulo: { fontSize: fonte.media, fontWeight: '700', color: cores.texto, marginBottom: espaco.md },
  label: { fontSize: fonte.pequena, fontWeight: '600', color: cores.texto, marginBottom: espaco.xs + 2 },
  ajudaMedico: { fontSize: fonte.pequena, color: cores.textoSuave, marginBottom: espaco.md },
  picker: {
    borderWidth: 1.5,
    borderColor: cores.borda,
    borderRadius: raio.md,
    backgroundColor: cores.superficie,
    minHeight: 48,
    justifyContent: 'center',
    overflow: 'hidden',
    marginBottom: espaco.md,
  },
  pickerInterno: { minHeight: 46, borderWidth: 0, backgroundColor: 'transparent', color: cores.texto },
  linha: { flexDirection: 'row', gap: espaco.md },
  flex: { flex: 1 },
  secao: {
    fontSize: fonte.pequena,
    fontWeight: '700',
    color: cores.primariaEscura,
    marginTop: espaco.md,
    marginBottom: espaco.sm,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: cores.superficie,
    borderRadius: raio.md,
    paddingLeft: espaco.lg,
    paddingVertical: espaco.sm,
    marginBottom: espaco.sm,
    ...sombra,
  },
  dia: { fontSize: fonte.normal, fontWeight: '600', color: cores.texto },
  horas: { fontSize: fonte.pequena, color: cores.textoSuave, marginTop: 2 },
});

export default HorariosScreen;
