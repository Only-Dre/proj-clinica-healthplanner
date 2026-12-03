import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';
import { cores, espaco, fonte } from '../theme';
import {
  DIAS_AGENDAMENTO,
  diasDeAtendimento,
  formatarData,
  horariosParaConsulta,
  proximosDias,
} from '../utils/datas';
import SeletorData from './SeletorData';
import SeletorHora from './SeletorHora';
import { TituloSecao } from './Formulario';

// Dia + horário dentro do atendimento do médico (pedido do paciente e
// remarcação do médico). buscarOcupadas(data) devolve as horas já tomadas.
// Avisa a escolha por onChange({ data, hora }); hora vazia = ainda não escolheu.
const SeletorAtendimento = ({ medicoId, horarios, buscarOcupadas, onChange, disabled }) => {
  const dias = useMemo(() => proximosDias(DIAS_AGENDAMENTO), []);
  const atendidos = useMemo(() => diasDeAtendimento(dias, medicoId, horarios), [dias, medicoId, horarios]);
  const [data, setData] = useState('');
  const [hora, setHora] = useState('');
  const [ocupadas, setOcupadas] = useState([]);
  const [carregando, setCarregando] = useState(false);

  // Ao trocar de médico, começa no primeiro dia em que ele atende e que ainda
  // tem horário pela frente (hoje pode já ter passado).
  useEffect(() => {
    const temFuturo = (d) =>
      horariosParaConsulta({ data: d, medicoId, horarios, somenteAtendimento: true }).opcoes.some((o) => !o.passou);
    setData(dias.find((d) => atendidos.has(d) && temFuturo(d)) || dias[0]);
    setHora('');
  }, [medicoId, atendidos]);

  useEffect(() => {
    if (!data) return;
    let ativo = true;
    setCarregando(true);
    Promise.resolve(buscarOcupadas(data))
      .then((lista) => ativo && setOcupadas(lista || []))
      .catch(() => ativo && setOcupadas([]))
      .finally(() => ativo && setCarregando(false));
    return () => {
      ativo = false;
    };
  }, [data, medicoId]);

  useEffect(() => {
    onChange({ data, hora });
  }, [data, hora]);

  const grade = horariosParaConsulta({
    data: data || dias[0],
    medicoId,
    horarios,
    consultas: ocupadas.map((h) => ({ medicoId, data, hora: h })),
    somenteAtendimento: true,
  });
  const opcoes = grade.opcoes.map((o) => ({ hora: o.hora, desabilitado: o.ocupado || o.passou }));

  if (atendidos.size === 0) {
    return <Text style={styles.aviso}>Este médico ainda não tem horários de atendimento cadastrados.</Text>;
  }

  return (
    <>
      <TituloSecao icone="calendar-outline" titulo="Dia" />
      <SeletorData
        dias={dias}
        valor={data}
        onChange={(d) => {
          setData(d);
          setHora('');
        }}
        destacados={atendidos}
        disabled={disabled}
      />
      <Text style={styles.ajuda}>• Dias marcados com ponto: dias de atendimento.</Text>

      <TituloSecao icone="time-outline" titulo={`Horário — ${formatarData(data)}`} />
      {carregando ? (
        <ActivityIndicator color={cores.primaria} style={styles.carregando} />
      ) : opcoes.length === 0 ? (
        <Text style={styles.aviso}>Sem atendimento neste dia. Escolha um dia marcado com ponto.</Text>
      ) : (
        <>
          <Text style={styles.ajuda}>
            Atendimento: {grade.atendimento.join(' e ')}.
            {opcoes.every((o) => o.desabilitado) ? ' Nenhum horário livre: escolha outro dia.' : ''}
          </Text>
          <SeletorHora opcoes={opcoes} valor={hora} onChange={setHora} />
        </>
      )}
    </>
  );
};

const styles = StyleSheet.create({
  ajuda: { color: cores.textoSuave, fontSize: fonte.pequena, marginBottom: espaco.md },
  aviso: { color: cores.textoSuave, fontSize: fonte.normal, marginBottom: espaco.md },
  carregando: { marginVertical: espaco.lg },
});

export default SeletorAtendimento;
