import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { mesDe, mesesDe, rotuloDia, rotuloMes } from '../utils/datas';
import { cores, espaco, fonte, raio } from '../theme';

const LARGURA = 64;

// Escolha de dia por toque, no lugar de digitar AAAA-MM-DD: setas trocam o mês
// e a faixa mostra os dias daquele mês (só os que estão em `dias`).
// `destacados` (Set de AAAA-MM-DD) ganha um ponto: dias em que o médico atende.
const SeletorData = ({ dias, valor, onChange, destacados, disabled }) => {
  const rolagem = useRef(null);
  const meses = useMemo(() => mesesDe(dias), [dias]);
  const [mes, setMes] = useState(valor ? mesDe(valor) : meses[0]);

  // Dia escolhido pelo app (ex.: primeiro dia livre) abre o mês dele.
  useEffect(() => {
    if (valor) setMes(mesDe(valor));
  }, [valor]);

  const diasDoMes = useMemo(() => dias.filter((d) => mesDe(d) === mes), [dias, mes]);
  const indiceMes = meses.indexOf(mes);

  // Mantém o dia escolhido à vista; ao trocar de mês sem escolher, volta ao início.
  useEffect(() => {
    const indice = diasDoMes.indexOf(valor);
    rolagem.current?.scrollTo({ x: Math.max(0, indice - 2) * (LARGURA + espaco.sm), animated: true });
  }, [valor, diasDoMes]);

  const irPara = (passo) => {
    const destino = meses[indiceMes + passo];
    if (destino) setMes(destino);
  };

  const seta = (passo, icone, rotulo) => {
    const inativa = disabled || !meses[indiceMes + passo];
    return (
      <Pressable
        onPress={() => irPara(passo)}
        disabled={inativa}
        accessibilityRole="button"
        accessibilityLabel={rotulo}
        accessibilityState={{ disabled: inativa }}
        hitSlop={8}
        style={[styles.seta, inativa && styles.setaInativa]}
      >
        <Ionicons name={icone} size={22} color={inativa ? cores.textoDesabilitado : cores.primaria} />
      </Pressable>
    );
  };

  return (
    <View>
      <View style={styles.cabecalho}>
        {seta(-1, 'chevron-back', 'Mês anterior')}
        <Text style={styles.mes} accessibilityRole="header">
          {rotuloMes(mes).replace(/^./, (letra) => letra.toUpperCase())}
        </Text>
        {seta(1, 'chevron-forward', 'Próximo mês')}
      </View>

      <ScrollView ref={rolagem} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.faixa}>
        {diasDoMes.map((iso) => {
          const { semana, dia, mes: mesCurto } = rotuloDia(iso);
          const ativo = iso === valor;
          return (
            <Pressable
              key={iso}
              onPress={() => onChange(iso)}
              disabled={disabled}
              accessibilityRole="button"
              accessibilityState={{ selected: ativo, disabled }}
              accessibilityLabel={`${semana} ${dia} de ${mesCurto}`}
              style={[styles.chip, ativo && styles.chipAtivo]}
            >
              <Text style={[styles.semana, ativo && styles.textoAtivo]}>{semana}</Text>
              <Text style={[styles.dia, ativo && styles.textoAtivo]}>{dia}</Text>
              <Text style={[styles.mesCurto, ativo && styles.textoAtivo]}>{mesCurto}</Text>
              <View style={[styles.ponto, destacados?.has(iso) && (ativo ? styles.pontoAtivo : styles.pontoVisivel)]} />
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  cabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: espaco.sm,
  },
  seta: {
    width: 40,
    height: 40,
    borderRadius: raio.total,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: cores.primariaClara,
  },
  setaInativa: { backgroundColor: cores.desabilitado },
  mes: { fontSize: fonte.media, fontWeight: '700', color: cores.texto },
  faixa: { gap: espaco.sm, paddingVertical: espaco.xs, marginBottom: espaco.md },
  chip: {
    width: LARGURA,
    paddingVertical: espaco.sm,
    alignItems: 'center',
    borderRadius: raio.md,
    borderWidth: 1.5,
    borderColor: cores.borda,
    backgroundColor: cores.superficie,
  },
  chipAtivo: { backgroundColor: cores.primaria, borderColor: cores.primaria },
  semana: { fontSize: 12, color: cores.textoSuave, fontWeight: '600' },
  dia: { fontSize: fonte.titulo, color: cores.texto, fontWeight: '700' },
  mesCurto: { fontSize: 12, color: cores.textoSuave },
  textoAtivo: { color: cores.branco },
  ponto: { width: 6, height: 6, borderRadius: 3, marginTop: espaco.xs, backgroundColor: 'transparent' },
  pontoVisivel: { backgroundColor: cores.primaria },
  pontoAtivo: { backgroundColor: cores.branco },
});

export default SeletorData;
