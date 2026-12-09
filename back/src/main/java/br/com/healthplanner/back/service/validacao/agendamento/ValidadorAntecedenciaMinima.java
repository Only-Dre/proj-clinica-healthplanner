package br.com.healthplanner.back.service.validacao.agendamento;

import java.time.LocalDateTime;

import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import br.com.healthplanner.back.exception.ValidacaoException;
import br.com.healthplanner.back.model.Consulta;

// A consulta deve ser agendada com antecedência mínima de 30 minutos.
@Component
@Order(20)
public class ValidadorAntecedenciaMinima implements ValidadorAgendamentoDeConsulta {

    static final int MINUTOS = 30;

    @Override
    public void validar(Consulta consulta) {
        if (consulta.getDataHora().isBefore(LocalDateTime.now().plusMinutes(MINUTOS))) {
            throw new ValidacaoException("A consulta deve ser agendada com antecedência mínima de 30 minutos.");
        }
    }
}
