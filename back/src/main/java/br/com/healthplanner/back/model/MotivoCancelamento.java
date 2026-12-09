package br.com.healthplanner.back.model;

import java.text.Normalizer;

import com.fasterxml.jackson.annotation.JsonCreator;

// Motivo obrigatório ao cancelar uma consulta.
public enum MotivoCancelamento {

    PACIENTE_DESISTIU,
    MEDICO_CANCELOU,
    OUTROS;

    // Aceita "PACIENTE_DESISTIU", "paciente_desistiu" ou "paciente desistiu" (com ou sem acento).
    // Valor desconhecido vira null e cai na validação do campo, com a lista de opções na mensagem.
    @JsonCreator
    public static MotivoCancelamento deTexto(String texto) {
        if (texto == null) return null;
        String normalizado = Normalizer.normalize(texto.trim(), Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .replaceAll("[\\s-]+", "_")
                .toUpperCase();
        for (MotivoCancelamento motivo : values()) {
            if (motivo.name().equals(normalizado)) return motivo;
        }
        return null;
    }
}
