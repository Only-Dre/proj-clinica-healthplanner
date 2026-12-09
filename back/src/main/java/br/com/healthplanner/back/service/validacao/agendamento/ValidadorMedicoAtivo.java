package br.com.healthplanner.back.service.validacao.agendamento;

import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import br.com.healthplanner.back.exception.ValidacaoException;
import br.com.healthplanner.back.model.Consulta;
import br.com.healthplanner.back.model.Medico;
import br.com.healthplanner.back.repository.MedicoRepository;

// Médico inativo (excluído) não pode ter consulta agendada.
// Sem médico informado não há o que conferir: o sorteio só escolhe médicos ativos.
@Component
@Order(50)
public class ValidadorMedicoAtivo implements ValidadorAgendamentoDeConsulta {

    private final MedicoRepository medicos;

    public ValidadorMedicoAtivo(MedicoRepository medicos) {
        this.medicos = medicos;
    }

    @Override
    public void validar(Consulta consulta) {
        if (consulta.getMedicoId() == null) return;
        Medico medico = medicos.findById(consulta.getMedicoId())
                .orElseThrow(() -> new ValidacaoException("Médico não encontrado."));
        if (!medico.estaAtivo()) {
            throw new ValidacaoException("Consulta não pode ser agendada com médico inativo.");
        }
    }
}
