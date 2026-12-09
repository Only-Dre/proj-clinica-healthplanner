package br.com.healthplanner.back.service.validacao.cancelamento;

import java.time.LocalDateTime;

import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import br.com.healthplanner.back.dto.DadosCancelamentoConsulta;
import br.com.healthplanner.back.exception.ValidacaoException;
import br.com.healthplanner.back.model.Consulta;

// O cancelamento só é permitido com antecedência mínima de 24 horas.
@Component
@Order(20)
public class ValidadorAntecedenciaCancelamento implements ValidadorCancelamentoDeConsulta {

    static final int HORAS = 24;

    @Override
    public void validar(Consulta consulta, DadosCancelamentoConsulta dados) {
        LocalDateTime inicio = consulta.getDataHora();
        if (inicio == null || inicio.isBefore(LocalDateTime.now().plusHours(HORAS))) {
            throw new ValidacaoException("A consulta só pode ser cancelada com antecedência mínima de 24 horas.");
        }
    }
}
