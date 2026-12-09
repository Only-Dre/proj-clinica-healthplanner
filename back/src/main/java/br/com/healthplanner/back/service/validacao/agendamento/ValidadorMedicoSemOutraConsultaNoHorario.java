package br.com.healthplanner.back.service.validacao.agendamento;

import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import br.com.healthplanner.back.exception.ValidacaoException;
import br.com.healthplanner.back.model.Consulta;
import br.com.healthplanner.back.repository.ConsultaRepository;

// Um mesmo médico não pode ter duas consultas na mesma data/hora. Como cada
// consulta dura 1 h, também não pode começar outra antes de a anterior terminar.
@Component
@Order(70)
public class ValidadorMedicoSemOutraConsultaNoHorario implements ValidadorAgendamentoDeConsulta {

    private final ConsultaRepository consultas;

    public ValidadorMedicoSemOutraConsultaNoHorario(ConsultaRepository consultas) {
        this.consultas = consultas;
    }

    @Override
    public void validar(Consulta consulta) {
        if (consulta.getMedicoId() == null) return;
        if (consultas.medicoOcupado(consulta.getMedicoId(), consulta)) {
            throw new ValidacaoException("O médico já tem outra consulta nessa data/hora.");
        }
    }
}
