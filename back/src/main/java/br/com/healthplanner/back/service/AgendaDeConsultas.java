package br.com.healthplanner.back.service;

import static br.com.healthplanner.back.exception.Validacao.naoEncontrado;
import static br.com.healthplanner.back.exception.Validacao.vazio;

import java.time.LocalDateTime;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;

import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import br.com.healthplanner.back.dto.DadosAgendamentoConsulta;
import br.com.healthplanner.back.dto.DadosCancelamentoConsulta;
import br.com.healthplanner.back.dto.DadosDetalhamentoConsulta;
import br.com.healthplanner.back.exception.ValidacaoException;
import br.com.healthplanner.back.model.Consulta;
import br.com.healthplanner.back.model.Medico;
import br.com.healthplanner.back.model.Paciente;
import br.com.healthplanner.back.repository.ConsultaRepository;
import br.com.healthplanner.back.repository.MedicoRepository;
import br.com.healthplanner.back.repository.PacienteRepository;
import br.com.healthplanner.back.service.validacao.agendamento.ValidadorAgendamentoDeConsulta;
import br.com.healthplanner.back.service.validacao.cancelamento.ValidadorCancelamentoDeConsulta;

// Agendamento e cancelamento de consultas. Cada regra de negócio é uma classe
// em service/validacao; o Spring injeta todas aqui como lista (na ordem do @Order),
// então uma regra nova é só mais uma classe, sem mexer neste serviço.
@Service
public class AgendaDeConsultas {

    private final ConsultaRepository consultas;
    private final MedicoRepository medicos;
    private final PacienteRepository pacientes;
    private final List<ValidadorAgendamentoDeConsulta> validadoresAgendamento;
    private final List<ValidadorCancelamentoDeConsulta> validadoresCancelamento;

    public AgendaDeConsultas(ConsultaRepository consultas, MedicoRepository medicos, PacienteRepository pacientes,
            List<ValidadorAgendamentoDeConsulta> validadoresAgendamento,
            List<ValidadorCancelamentoDeConsulta> validadoresCancelamento) {
        this.consultas = consultas;
        this.medicos = medicos;
        this.pacientes = pacientes;
        this.validadoresAgendamento = validadoresAgendamento;
        this.validadoresCancelamento = validadoresCancelamento;
    }

    @Transactional
    public DadosDetalhamentoConsulta agendar(DadosAgendamentoConsulta dados) {
        Paciente paciente = pacientes.findById(dados.idPaciente())
                .orElseThrow(() -> new ValidacaoException("Paciente não encontrado."));
        Medico medicoInformado = dados.idMedico() == null ? null
                : medicos.findById(dados.idMedico())
                        .orElseThrow(() -> new ValidacaoException("Médico não encontrado."));
        LocalDateTime dataHora = dados.dataHora();

        Consulta consulta = new Consulta();
        consulta.setPacienteId(paciente.getId());
        consulta.setMedicoId(medicoInformado == null ? null : medicoInformado.getId());
        consulta.setData(dataHora.toLocalDate().toString());
        consulta.setHora(dataHora.toLocalTime().toString());
        consulta.setStatus(Consulta.AGENDADA);
        consulta.setPrecisaRemarcar(false);
        consulta.setLembreteMinutos(dados.lembreteMinutos());

        // Sem médico, as regras dele são puladas aqui: o sorteio só escolhe ativos e livres
        validar(consulta);
        Medico medico = medicoInformado != null ? medicoInformado : sortearMedicoLivre(consulta, dados.especialidade());

        consulta.setMedicoId(medico.getId());
        consulta.setMedicoNome(medico.getNome());
        consulta.setPacienteNome(paciente.getNome());
        // Valor cobrado: o do médico no momento da marcação
        consulta.setValor(medico.getValorConsulta());
        return new DadosDetalhamentoConsulta(consultas.save(consulta));
    }

    // Roda todas as regras de agendamento. Também usado pelo AgendaService na
    // edição, remarcação e aceite de pedido, para as regras valerem em todo lugar.
    public void validar(Consulta consulta) {
        validadoresAgendamento.forEach(validador -> validador.validar(consulta));
    }

    @Transactional
    public void cancelar(Long id, DadosCancelamentoConsulta dados) {
        Consulta consulta = consultas.findById(id).orElseThrow(() -> naoEncontrado("Consulta não encontrada."));
        if (dados == null || dados.motivo() == null) {
            throw new ValidacaoException(DadosCancelamentoConsulta.MENSAGEM_MOTIVO);
        }
        validadoresCancelamento.forEach(validador -> validador.validar(consulta, dados));
        consulta.cancelar(dados.motivo());
        consultas.save(consulta);
    }

    // Um médico ativo, sem consulta sobreposta na data/hora, escolhido ao acaso.
    private Medico sortearMedicoLivre(Consulta consulta, String especialidade) {
        List<Medico> candidatos = vazio(especialidade)
                ? medicos.findByAtivoTrue(Sort.by("id"))
                : medicos.findByAtivoTrueAndEspecialidadeIgnoreCase(especialidade.trim());
        List<Medico> livres = candidatos.stream()
                .filter(m -> !consultas.medicoOcupado(m.getId(), consulta))
                .toList();
        if (livres.isEmpty()) {
            throw new ValidacaoException(vazio(especialidade)
                    ? "Nenhum médico disponível nessa data/hora."
                    : "Nenhum médico de " + especialidade.trim() + " disponível nessa data/hora.");
        }
        return livres.get(ThreadLocalRandom.current().nextInt(livres.size()));
    }
}
