package br.com.healthplanner.back.controller;

import static br.com.healthplanner.back.exception.Validacao.invalido;
import static br.com.healthplanner.back.exception.Validacao.naoEncontrado;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import br.com.healthplanner.back.auth.config.Acesso;
import br.com.healthplanner.back.model.Consulta;
import br.com.healthplanner.back.model.Usuario;
import br.com.healthplanner.back.repository.ConsultaRepository;
import br.com.healthplanner.back.service.AgendaService;

@RestController
@RequestMapping("/consultas")
public class ConsultaController {

    private final ConsultaRepository consultas;
    private final AgendaService agenda;
    private final Acesso acesso;

    public ConsultaController(ConsultaRepository consultas, AgendaService agenda, Acesso acesso) {
        this.consultas = consultas;
        this.agenda = agenda;
        this.acesso = acesso;
    }

    // Em ordem cronológica, com as canceladas (o app separa próximas e histórico).
    // Recepção vê todas; médico, só as dele; paciente, só as dele.
    // ?pacienteId= filtra o histórico de um paciente (o app ainda manda ?_sort=... do json-server; é ignorado).
    @GetMapping
    public List<Consulta> listar(@RequestParam(required = false) Long pacienteId) {
        Usuario usuario = acesso.atual();
        List<Consulta> lista;
        if (usuario.temPerfil(Acesso.MEDICO)) {
            lista = usuario.getMedicoId() == null ? List.of()
                    : consultas.findByMedicoIdOrderByDataAscHoraAsc(usuario.getMedicoId());
        } else if (usuario.temPerfil(Acesso.PACIENTE)) {
            lista = usuario.getPacienteId() == null ? List.of()
                    : consultas.findByPacienteIdOrderByDataAscHoraAsc(usuario.getPacienteId());
        } else {
            lista = consultas.findAllByOrderByDataAscHoraAsc();
        }
        return pacienteId == null ? lista
                : lista.stream().filter(c -> pacienteId.equals(c.getPacienteId())).toList();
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

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Consulta criar(@RequestBody Consulta consulta) {
        consulta.setId(null);
        consulta.setStatus(Consulta.AGENDADA);
        consulta.setPrecisaRemarcar(false);
        agenda.validarConsulta(consulta, null);
        return consultas.save(consulta);
    }

    @PutMapping("/{id}")
    public Consulta atualizar(@PathVariable Long id, @RequestBody Consulta consulta) {
        Consulta atual = consultas.findById(id).orElseThrow(() -> naoEncontrado("Consulta não encontrada."));
        if (Consulta.CANCELADA.equals(atual.getStatus())) {
            throw invalido("Consulta cancelada não pode ser alterada.");
        }
        consulta.setId(id);
        consulta.setStatus(Consulta.AGENDADA);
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

    // Cancelar não apaga: a consulta continua no histórico de médico e paciente.
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> excluir(@PathVariable Long id) {
        Consulta consulta = consultas.findById(id).orElseThrow(() -> naoEncontrado("Consulta não encontrada."));
        if (!Consulta.CANCELADA.equals(consulta.getStatus())) {
            if (!AgendaService.noFuturo(consulta.getData(), consulta.getHora())) {
                throw invalido("Consultas que já aconteceram não podem ser canceladas.");
            }
            consulta.setStatus(Consulta.CANCELADA);
            consulta.setPrecisaRemarcar(false);
            consultas.save(consulta);
        }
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
        c.setValor(origem.getValor());
        c.setLembreteMinutos(origem.getLembreteMinutos());
        c.setNotificationId(origem.getNotificationId());
        return c;
    }
}
