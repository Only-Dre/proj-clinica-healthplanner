package br.com.healthplanner.back.service.validacao.agendamento;

import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import br.com.healthplanner.back.exception.ValidacaoException;
import br.com.healthplanner.back.model.Consulta;
import br.com.healthplanner.back.model.Paciente;
import br.com.healthplanner.back.repository.PacienteRepository;

// Paciente inativo (excluído) não pode ter consulta agendada.
@Component
@Order(40)
public class ValidadorPacienteAtivo implements ValidadorAgendamentoDeConsulta {

    private final PacienteRepository pacientes;

    public ValidadorPacienteAtivo(PacienteRepository pacientes) {
        this.pacientes = pacientes;
    }

    @Override
    public void validar(Consulta consulta) {
        Paciente paciente = pacientes.findById(consulta.getPacienteId())
                .orElseThrow(() -> new ValidacaoException("Paciente não encontrado."));
        if (!paciente.estaAtivo()) {
            throw new ValidacaoException("Consulta não pode ser agendada para paciente inativo.");
        }
    }
}
