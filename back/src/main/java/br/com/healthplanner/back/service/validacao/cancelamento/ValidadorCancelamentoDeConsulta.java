package br.com.healthplanner.back.service.validacao.cancelamento;

import br.com.healthplanner.back.dto.DadosCancelamentoConsulta;
import br.com.healthplanner.back.model.Consulta;

// Uma regra de cancelamento por implementação, injetadas como lista no AgendaDeConsultas.
public interface ValidadorCancelamentoDeConsulta {

    void validar(Consulta consulta, DadosCancelamentoConsulta dados);
}
