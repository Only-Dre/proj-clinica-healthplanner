package br.com.healthplanner.back.service.validacao.agendamento;

import java.util.Objects;

import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import br.com.healthplanner.back.exception.ValidacaoException;
import br.com.healthplanner.back.model.Consulta;
import br.com.healthplanner.back.repository.ConsultaRepository;

// Um mesmo paciente não pode ter mais de uma consulta (não cancelada) no mesmo dia.
@Component
@Order(60)
public class ValidadorPacienteSemOutraConsultaNoDia implements ValidadorAgendamentoDeConsulta {

    private final ConsultaRepository consultas;

    public ValidadorPacienteSemOutraConsultaNoDia(ConsultaRepository consultas) {
        this.consultas = consultas;
    }

    @Override
    public void validar(Consulta consulta) {
        boolean outraNoDia = consultas
                .findByPacienteIdAndDataAndStatusNot(consulta.getPacienteId(), consulta.getData(), Consulta.CANCELADA)
                .stream()
                .anyMatch(outra -> !Objects.equals(outra.getId(), consulta.getId()));
        if (outraNoDia) {
            throw new ValidacaoException("O paciente já tem uma consulta agendada nesse dia.");
        }
    }
}
