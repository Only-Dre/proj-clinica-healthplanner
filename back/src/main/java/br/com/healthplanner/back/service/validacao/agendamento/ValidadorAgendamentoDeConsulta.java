package br.com.healthplanner.back.service.validacao.agendamento;

import br.com.healthplanner.back.model.Consulta;

// Uma regra de agendamento por implementação. O AgendaDeConsultas recebe todas
// como lista e roda uma a uma (ordem do @Order); a primeira que falhar lança
// ValidacaoException. Vale para consulta nova, edição de horário, remarcação e
// pedido aceito. consulta.getId() é null quando a consulta ainda não existe;
// consulta.getMedicoId() é null quando o médico vai ser sorteado.
public interface ValidadorAgendamentoDeConsulta {

    void validar(Consulta consulta);
}
