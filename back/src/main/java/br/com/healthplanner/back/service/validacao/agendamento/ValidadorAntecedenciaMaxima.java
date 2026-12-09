package br.com.healthplanner.back.service.validacao.agendamento;

import java.time.LocalDate;

import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import br.com.healthplanner.back.exception.ValidacaoException;
import br.com.healthplanner.back.model.Consulta;

// Mesmo limite do calendário do app (DIAS_AGENDAMENTO em front/src/utils/datas.js).
@Component
@Order(30)
public class ValidadorAntecedenciaMaxima implements ValidadorAgendamentoDeConsulta {

    @Override
    public void validar(Consulta consulta) {
        if (consulta.getDataHora().toLocalDate().isAfter(LocalDate.now().plusYears(1))) {
            throw new ValidacaoException("A consulta pode ser agendada com no máximo 1 ano de antecedência.");
        }
    }
}
