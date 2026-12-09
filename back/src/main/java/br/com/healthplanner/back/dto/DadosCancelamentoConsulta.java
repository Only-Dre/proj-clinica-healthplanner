package br.com.healthplanner.back.dto;

import br.com.healthplanner.back.model.MotivoCancelamento;
import jakarta.validation.constraints.NotNull;

// Corpo do DELETE /consultas/{id}
public record DadosCancelamentoConsulta(

        @NotNull(message = MENSAGEM_MOTIVO)
        MotivoCancelamento motivo) {

    public static final String MENSAGEM_MOTIVO =
            "Informe o motivo do cancelamento: PACIENTE_DESISTIU, MEDICO_CANCELOU ou OUTROS.";
}
