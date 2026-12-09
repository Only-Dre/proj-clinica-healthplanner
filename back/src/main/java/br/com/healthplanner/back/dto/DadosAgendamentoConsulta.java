package br.com.healthplanner.back.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeParseException;

import com.fasterxml.jackson.annotation.JsonAlias;

import br.com.healthplanner.back.exception.ValidacaoException;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

// Corpo do POST /consultas. O médico é opcional: sem ele, o sistema sorteia um
// médico ativo e livre na data/hora (da especialidade, se for informada).
// A data/hora pode vir junta ("data": "2026-12-10T10:00") ou separada, como o
// app envia ("data": "2026-12-10", "hora": "10:00"). Os ids também são aceitos
// como medicoId/pacienteId, os nomes usados pelo app.
public record DadosAgendamentoConsulta(

        @NotNull(message = "Informe o paciente.")
        @JsonAlias("pacienteId")
        Long idPaciente,

        @JsonAlias("medicoId")
        Long idMedico,

        String especialidade,

        @NotBlank(message = "Informe a data e a hora da consulta.")
        @Pattern(regexp = "^\\d{4}-\\d{2}-\\d{2}(T([01]\\d|2[0-3]):[0-5]\\d(:00(\\.0+)?)?)?$",
                message = "Use AAAA-MM-DDTHH:MM (ou a data AAAA-MM-DD com a hora no campo hora).")
        String data,

        @Pattern(regexp = "^([01]\\d|2[0-3]):[0-5]\\d$", message = "Informe a hora no formato HH:MM.")
        String hora,

        // Antecedência do lembrete no aparelho, até 7 dias
        @Min(value = 0, message = "Antecedência do lembrete inválida.")
        @Max(value = 10080, message = "Antecedência do lembrete inválida.")
        Integer lembreteMinutos) {

    // Data e hora já conferidas pelo @Valid; falta só a combinação (hora no
    // campo certo) e datas que não existem, como 2026-02-30.
    public LocalDateTime dataHora() {
        String horaInformada = data.length() > 10 ? data.substring(11, 16) : hora;
        if (horaInformada == null) {
            throw new ValidacaoException("Informe a hora da consulta.");
        }
        try {
            return LocalDate.parse(data.substring(0, 10)).atTime(LocalTime.parse(horaInformada));
        } catch (DateTimeParseException e) {
            throw new ValidacaoException("Data da consulta inválida.");
        }
    }
}
