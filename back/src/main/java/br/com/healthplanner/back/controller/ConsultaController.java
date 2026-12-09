package br.com.healthplanner.back.controller;

import static br.com.healthplanner.back.exception.Validacao.invalido;
import static br.com.healthplanner.back.exception.Validacao.naoEncontrado;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.util.UriComponentsBuilder;

import br.com.healthplanner.back.auth.config.Acesso;
import br.com.healthplanner.back.dto.DadosAgendamentoConsulta;
import br.com.healthplanner.back.dto.DadosCancelamentoConsulta;
import br.com.healthplanner.back.dto.DadosDetalhamentoConsulta;
import br.com.healthplanner.back.model.Consulta;
import br.com.healthplanner.back.model.Usuario;
import br.com.healthplanner.back.repository.ConsultaRepository;
import br.com.healthplanner.back.service.AgendaDeConsultas;
import br.com.healthplanner.back.service.AgendaService;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/consultas")
public class ConsultaController {

    private final ConsultaRepository consultas;
    private final AgendaService agenda;
    private final AgendaDeConsultas agendaDeConsultas;
    private final Acesso acesso;

    public ConsultaController(ConsultaRepository consultas, AgendaService agenda,
            AgendaDeConsultas agendaDeConsultas, Acesso acesso) {
        this.consultas = consultas;
        this.agenda = agenda;
        this.agendaDeConsultas = agendaDeConsultas;
        this.acesso = acesso;
    }

    // Paginada e em ordem cronológica (data/hora), com as canceladas identificadas
    // por status/cancelada/motivoCancelamento (o app separa próximas e histórico).
    // Recepção vê todas; médico, só as dele; paciente, só as dele.
    // ?pacienteId= filtra o histórico de um paciente; ?page=&size=&sort= controlam a página.
    @GetMapping
    public Page<DadosDetalhamentoConsulta> listar(@RequestParam(required = false) Long pacienteId,
            @PageableDefault(size = 10, sort = { "data", "hora" }) Pageable paginacao) {
        Usuario usuario = acesso.atual();
        Page<Consulta> pagina;
        if (usuario.temPerfil(Acesso.MEDICO)) {
            Long medicoId = usuario.getMedicoId();
            pagina = medicoId == null ? Page.empty(paginacao)
                    : pacienteId == null ? consultas.findByMedicoId(medicoId, paginacao)
                    : consultas.findByMedicoIdAndPacienteId(medicoId, pacienteId, paginacao);
        } else if (usuario.temPerfil(Acesso.PACIENTE)) {
            Long proprio = usuario.getPacienteId();
            boolean outroPaciente = pacienteId != null && !pacienteId.equals(proprio);
            pagina = proprio == null || outroPaciente ? Page.empty(paginacao)
                    : consultas.findByPacienteId(proprio, paginacao);
        } else {
            pagina = pacienteId == null ? consultas.findAll(paginacao)
                    : consultas.findByPacienteId(pacienteId, paginacao);
        }
        return pagina.map(DadosDetalhamentoConsulta::new);
    }

    @GetMapping("/{id}")
    public Consulta buscar(@PathVariable Long id) {
        Consulta consulta = consultas.findById(id).orElseThrow(() -> naoEncontrado("Consulta não encontrada."));
        Usuario usuario = acesso.atual();
        boolean permitido = usuario.temPerfil(Acesso.RECEPCAO)
                || (usuario.temPerfil(Acesso.MEDICO) && consulta.getMedicoId().equals(usuario.getMedicoId()))
                || (usuario.temPerfil(Acesso.PACIENTE) && consulta.getPacienteId().equals(usuario.getPacienteId()));
        if (!permitido) throw Acesso.proibido();
        return consulta;
    }

    // Agendamento: 201 com Location /consultas/{id}. As regras de negócio ficam
    // nos validadores do AgendaDeConsultas, não aqui.
    @PostMapping
    public ResponseEntity<DadosDetalhamentoConsulta> agendar(@RequestBody @Valid DadosAgendamentoConsulta dados,
            UriComponentsBuilder uriBuilder) {
        DadosDetalhamentoConsulta consulta = agendaDeConsultas.agendar(dados);
        var uri = uriBuilder.path("/consultas/{id}").buildAndExpand(consulta.id()).toUri();
        return ResponseEntity.created(uri).body(consulta);
    }

    @PutMapping("/{id}")
    public Consulta atualizar(@PathVariable Long id, @RequestBody Consulta consulta) {
        Consulta atual = consultas.findById(id).orElseThrow(() -> naoEncontrado("Consulta não encontrada."));
        if (Consulta.CANCELADA.equals(atual.getStatus())) {
            throw invalido("Consulta cancelada não pode ser alterada.");
        }
        consulta.setId(id);
        consulta.setStatus(Consulta.AGENDADA);
        consulta.setMotivoCancelamento(null);
        // A recepção decidiu o novo horário: a pendência de remarcação (se havia) está resolvida
        consulta.setPrecisaRemarcar(false);
        agenda.validarConsulta(consulta, atual);
        return consultas.save(consulta);
    }

    // O médico remarca uma consulta que ficou fora dos horários dele (ou a recepção, por ele).
    // Só muda data e hora; o novo horário precisa estar dentro do atendimento do médico.
    @PutMapping("/{id}/remarcar")
    public Consulta remarcar(@PathVariable Long id, @RequestBody Consulta novo) {
        Consulta atual = consultas.findById(id).orElseThrow(() -> naoEncontrado("Consulta não encontrada."));
        Usuario usuario = acesso.atual();
        if (usuario.temPerfil(Acesso.MEDICO)) {
            if (!atual.getMedicoId().equals(usuario.getMedicoId())) throw Acesso.proibido();
            if (!Boolean.TRUE.equals(atual.getPrecisaRemarcar())) {
                throw invalido("Esta consulta não precisa ser remarcada. Para outras mudanças, fale com a recepção.");
            }
        }
        if (Consulta.CANCELADA.equals(atual.getStatus())) {
            throw invalido("Consulta cancelada não pode ser alterada.");
        }
        AgendaService.validarDataHora(novo.getData(), novo.getHora());
        if (!agenda.dentroDoAtendimento(atual.getMedicoId(), novo.getData(), novo.getHora())) {
            throw invalido("Escolha um dia e horário dentro do atendimento do médico.");
        }

        Consulta remarcada = copiar(atual);
        remarcada.setData(novo.getData());
        remarcada.setHora(novo.getHora());
        remarcada.setPrecisaRemarcar(false);
        agenda.validarConsulta(remarcada, atual);
        return consultas.save(remarcada);
    }

    // Cancelamento com motivo obrigatório ({ "motivo": "PACIENTE_DESISTIU" | "MEDICO_CANCELOU" | "OUTROS" })
    // e antecedência mínima de 24 h. Cancelar não apaga: a consulta continua no histórico.
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> cancelar(@PathVariable Long id,
            @RequestBody(required = false) @Valid DadosCancelamentoConsulta dados) {
        agendaDeConsultas.cancelar(id, dados);
        return ResponseEntity.noContent().build();
    }

    private static Consulta copiar(Consulta origem) {
        Consulta c = new Consulta();
        c.setId(origem.getId());
        c.setMedicoId(origem.getMedicoId());
        c.setPacienteId(origem.getPacienteId());
        c.setData(origem.getData());
        c.setHora(origem.getHora());
        c.setStatus(origem.getStatus());
        c.setMotivoCancelamento(origem.getMotivoCancelamento());
        c.setValor(origem.getValor());
        c.setLembreteMinutos(origem.getLembreteMinutos());
        c.setNotificationId(origem.getNotificationId());
        return c;
    }
}
