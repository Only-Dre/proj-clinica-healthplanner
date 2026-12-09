package br.com.healthplanner.back.service.validacao;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.TemporalAdjusters;

import org.junit.jupiter.api.Test;

import br.com.healthplanner.back.exception.ValidacaoException;
import br.com.healthplanner.back.model.Consulta;
import br.com.healthplanner.back.service.validacao.agendamento.ValidadorAntecedenciaMinima;
import br.com.healthplanner.back.service.validacao.agendamento.ValidadorHorarioFuncionamentoClinica;
import br.com.healthplanner.back.service.validacao.cancelamento.ValidadorAntecedenciaCancelamento;

// Regras que dependem do relógio, testadas sem subir a aplicação.
class ValidadoresTest {

    private static Consulta em(LocalDateTime dataHora) {
        Consulta c = new Consulta();
        c.setData(dataHora.toLocalDate().toString());
        c.setHora(dataHora.toLocalTime().withSecond(0).withNano(0).toString());
        return c;
    }

    private static LocalDateTime proxima(DayOfWeek dia, int hora, int minuto) {
        return LocalDate.now().with(TemporalAdjusters.next(dia)).atTime(hora, minuto);
    }

    @Test
    void funcionamentoDeSegundaASabadoDas7As19() {
        var validador = new ValidadorHorarioFuncionamentoClinica();

        assertThatCode(() -> validador.validar(em(proxima(DayOfWeek.MONDAY, 7, 0)))).doesNotThrowAnyException();
        assertThatCode(() -> validador.validar(em(proxima(DayOfWeek.SATURDAY, 18, 0)))).doesNotThrowAnyException();

        assertThatThrownBy(() -> validador.validar(em(proxima(DayOfWeek.SUNDAY, 10, 0))))
                .isInstanceOf(ValidacaoException.class);
        assertThatThrownBy(() -> validador.validar(em(proxima(DayOfWeek.MONDAY, 6, 59))))
                .isInstanceOf(ValidacaoException.class);
        // começaria 18:01 e terminaria depois das 19:00
        assertThatThrownBy(() -> validador.validar(em(proxima(DayOfWeek.FRIDAY, 18, 1))))
                .isInstanceOf(ValidacaoException.class);
        assertThatThrownBy(() -> validador.validar(em(proxima(DayOfWeek.FRIDAY, 23, 30))))
                .isInstanceOf(ValidacaoException.class);
    }

    @Test
    void antecedenciaMinimaDe30Minutos() {
        var validador = new ValidadorAntecedenciaMinima();

        assertThatThrownBy(() -> validador.validar(em(LocalDateTime.now().plusMinutes(20))))
                .isInstanceOf(ValidacaoException.class)
                .hasMessageContaining("30 minutos");
        assertThatCode(() -> validador.validar(em(LocalDateTime.now().plusMinutes(32))))
                .doesNotThrowAnyException();
    }

    @Test
    void cancelamentoComAntecedenciaDe24Horas() {
        var validador = new ValidadorAntecedenciaCancelamento();

        assertThatThrownBy(() -> validador.validar(em(LocalDateTime.now().plusHours(23)), null))
                .isInstanceOf(ValidacaoException.class)
                .hasMessageContaining("24 horas");
        assertThatCode(() -> validador.validar(em(LocalDateTime.now().plusHours(25)), null))
                .doesNotThrowAnyException();
    }
}
