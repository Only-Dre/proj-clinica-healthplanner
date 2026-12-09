package br.com.healthplanner.back.service.validacao.cancelamento;

import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import br.com.healthplanner.back.dto.DadosCancelamentoConsulta;
import br.com.healthplanner.back.exception.ValidacaoException;
import br.com.healthplanner.back.model.Consulta;

// Uma consulta já cancelada não é cancelada de novo (o motivo original fica).
@Component
@Order(10)
public class ValidadorConsultaNaoCancelada implements ValidadorCancelamentoDeConsulta {

    @Override
    public void validar(Consulta consulta, DadosCancelamentoConsulta dados) {
        if (consulta.isCancelada()) {
            throw new ValidacaoException("Esta consulta já foi cancelada.");
        }
    }
}
