package br.com.healthplanner.back.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import br.com.healthplanner.back.model.Consulta;
import br.com.healthplanner.back.model.MotivoCancelamento;

// Consulta como sai na listagem e na resposta do agendamento.
// status/cancelada/motivoCancelamento identificam as canceladas; os demais
// campos são os que o app já usava (lembrete, valor, remarcação).
public record DadosDetalhamentoConsulta(
        Long id,
        Long pacienteId,
        String pacienteNome,
        Long medicoId,
        String medicoNome,
        LocalDateTime dataHora,
        String data,
        String hora,
        String status,
        boolean cancelada,
        MotivoCancelamento motivoCancelamento,
        BigDecimal valor,
        Boolean precisaRemarcar,
        Integer lembreteMinutos,
        String notificationId) {

    public DadosDetalhamentoConsulta(Consulta c) {
        this(c.getId(), c.getPacienteId(), c.getPacienteNome(), c.getMedicoId(), c.getMedicoNome(),
                c.getDataHora(), c.getData(), c.getHora(), c.getStatus(), c.isCancelada(),
                c.getMotivoCancelamento(), c.getValor(), c.getPrecisaRemarcar(), c.getLembreteMinutos(),
                c.getNotificationId());
    }
}
