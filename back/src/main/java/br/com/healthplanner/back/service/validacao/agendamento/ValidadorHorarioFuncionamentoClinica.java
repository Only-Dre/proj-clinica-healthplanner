package br.com.healthplanner.back.service.validacao.agendamento;

import java.time.DayOfWeek;
import java.time.LocalDateTime;
import java.time.LocalTime;

import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import br.com.healthplanner.back.exception.ValidacaoException;
import br.com.healthplanner.back.model.Consulta;

// A clínica funciona de segunda a sábado, das 07:00 às 19:00. Como a consulta
// dura 1 h, a última começa às 18:00.
@Component
@Order(10)
public class ValidadorHorarioFuncionamentoClinica implements ValidadorAgendamentoDeConsulta {

    static final LocalTime ABERTURA = LocalTime.of(7, 0);
    static final LocalTime FECHAMENTO = LocalTime.of(19, 0);

    @Override
    public void validar(Consulta consulta) {
        LocalDateTime inicio = consulta.getDataHora();
        LocalTime horaInicio = inicio.toLocalTime();
        LocalTime horaFim = horaInicio.plusMinutes(Consulta.DURACAO_MINUTOS);

        boolean domingo = inicio.getDayOfWeek() == DayOfWeek.SUNDAY;
        boolean antesDaAbertura = horaInicio.isBefore(ABERTURA);
        boolean depoisDoFechamento = horaFim.isAfter(FECHAMENTO) || horaFim.isBefore(horaInicio);

        if (domingo || antesDaAbertura || depoisDoFechamento) {
            throw new ValidacaoException("Consulta fora do horário de funcionamento da clínica: "
                    + "segunda a sábado, das 07:00 às 19:00 (último horário às 18:00).");
        }
    }
}
