package br.com.healthplanner.back.controller;

import static br.com.healthplanner.back.exception.Validacao.conflito;
import static br.com.healthplanner.back.exception.Validacao.invalido;
import static br.com.healthplanner.back.exception.Validacao.naoEncontrado;
import static br.com.healthplanner.back.exception.Validacao.vazio;

import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import br.com.healthplanner.back.auth.config.Acesso;
import br.com.healthplanner.back.model.Consulta;
import br.com.healthplanner.back.model.Medico;
import br.com.healthplanner.back.model.Paciente;
import br.com.healthplanner.back.model.PedidoConsulta;
import br.com.healthplanner.back.model.Usuario;
import br.com.healthplanner.back.repository.ConsultaRepository;
import br.com.healthplanner.back.repository.MedicoRepository;
import br.com.healthplanner.back.repository.PacienteRepository;
import br.com.healthplanner.back.repository.PedidoConsultaRepository;
import br.com.healthplanner.back.service.AgendaService;

// Paciente pede (POST) ou desiste (DELETE); recepção aceita ou recusa.
@RestController
@RequestMapping("/pedidos")
public class PedidoConsultaController {

    private final PedidoConsultaRepository pedidos;
    private final ConsultaRepository consultas;
    private final MedicoRepository medicos;
    private final PacienteRepository pacientes;
    private final AgendaService agenda;
    private final Acesso acesso;

    public PedidoConsultaController(PedidoConsultaRepository pedidos, ConsultaRepository consultas,
            MedicoRepository medicos, PacienteRepository pacientes, AgendaService agenda, Acesso acesso) {
        this.pedidos = pedidos;
        this.consultas = consultas;
        this.medicos = medicos;
        this.pacientes = pacientes;
        this.agenda = agenda;
        this.acesso = acesso;
    }

    // Recepção: todos (mais recentes primeiro; o app põe os pendentes no topo). Paciente: os dele.
    @GetMapping
    public List<PedidoConsulta> listar() {
        Usuario usuario = acesso.atual();
        if (usuario.temPerfil(Acesso.RECEPCAO)) return pedidos.findAllByOrderByCriadoEmDesc();
        if (usuario.temPerfil(Acesso.PACIENTE) && usuario.getPacienteId() != null) {
            return pedidos.findByPacienteIdOrderByCriadoEmDesc(usuario.getPacienteId());
        }
        return List.of();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PedidoConsulta pedir(@RequestBody PedidoConsulta pedido) {
        Usuario usuario = acesso.atual();
        if (usuario.getPacienteId() == null) {
            throw invalido("Seu login não está ligado a um cadastro de paciente. Fale com a recepção.");
        }
        Paciente paciente = pacientes.findById(usuario.getPacienteId())
                .orElseThrow(() -> invalido("Paciente não encontrado."));
        if (pedido.getMedicoId() == null) throw invalido("Escolha o médico.");
        Medico medico = medicos.findById(pedido.getMedicoId()).filter(Medico::estaAtivo)
                .orElseThrow(() -> invalido("Médico não encontrado."));

        AgendaService.validarDataHora(pedido.getData(), pedido.getHora());
        if (!agenda.dentroDoAtendimento(medico.getId(), pedido.getData(), pedido.getHora())) {
            throw invalido("Escolha um dia e horário dentro do atendimento do médico.");
        }
        if (agenda.horasOcupadas(medico.getId(), pedido.getData()).contains(pedido.getHora())) {
            throw conflito("Este horário já está ocupado. Escolha outro.");
        }
        if (pedidos.existsByPacienteIdAndMedicoIdAndDataAndHoraAndStatus(paciente.getId(), medico.getId(),
                pedido.getData(), pedido.getHora(), PedidoConsulta.PENDENTE)) {
            throw conflito("Você já pediu este horário. Aguarde a resposta da recepção.");
        }
        if (pedido.getObservacao() != null && pedido.getObservacao().length() > 500) {
            throw invalido("A observação pode ter no máximo 500 caracteres.");
        }

        pedido.setId(null);
        pedido.setPacienteId(paciente.getId());
        pedido.setPacienteNome(paciente.getNome());
        pedido.setMedicoNome(medico.getNome());
        pedido.setStatus(PedidoConsulta.PENDENTE);
        pedido.setMotivoRecusa(null);
        pedido.setConsultaId(null);
        pedido.setCriadoEm(LocalDateTime.now().truncatedTo(ChronoUnit.SECONDS).toString());
        return pedidos.save(pedido);
    }

    // O paciente desiste de um pedido que ainda não foi respondido.
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> desistir(@PathVariable Long id) {
        PedidoConsulta pedido = pendente(id);
        if (!pedido.getPacienteId().equals(acesso.atual().getPacienteId())) throw Acesso.proibido();
        pedido.setStatus(PedidoConsulta.CANCELADO);
        pedidos.save(pedido);
        return ResponseEntity.noContent().build();
    }

    // Aceitar cria a consulta com o dia e horário pedidos (mesmas regras do agendamento).
    @PostMapping("/{id}/aceitar")
    @Transactional
    public PedidoConsulta aceitar(@PathVariable Long id) {
        PedidoConsulta pedido = pendente(id);
        Consulta consulta = new Consulta();
        consulta.setMedicoId(pedido.getMedicoId());
        consulta.setPacienteId(pedido.getPacienteId());
        consulta.setData(pedido.getData());
        consulta.setHora(pedido.getHora());
        consulta.setStatus(Consulta.AGENDADA);
        consulta.setPrecisaRemarcar(false);
        consulta.setLembreteMinutos(0);
        agenda.validarConsulta(consulta, null);
        Consulta salva = consultas.save(consulta);

        pedido.setStatus(PedidoConsulta.ACEITO);
        pedido.setConsultaId(salva.getId());
        return pedidos.save(pedido);
    }

    @PostMapping("/{id}/recusar")
    public PedidoConsulta recusar(@PathVariable Long id, @RequestBody PedidoConsulta corpo) {
        PedidoConsulta pedido = pendente(id);
        if (corpo == null || vazio(corpo.getMotivoRecusa())) {
            throw invalido("Informe o motivo da recusa para o paciente.");
        }
        if (corpo.getMotivoRecusa().length() > 500) {
            throw invalido("O motivo pode ter no máximo 500 caracteres.");
        }
        pedido.setStatus(PedidoConsulta.RECUSADO);
        pedido.setMotivoRecusa(corpo.getMotivoRecusa().trim());
        return pedidos.save(pedido);
    }

    private PedidoConsulta pendente(Long id) {
        PedidoConsulta pedido = pedidos.findById(id).orElseThrow(() -> naoEncontrado("Pedido não encontrado."));
        if (!PedidoConsulta.PENDENTE.equals(pedido.getStatus())) {
            throw invalido("Este pedido já foi respondido.");
        }
        return pedido;
    }
}
