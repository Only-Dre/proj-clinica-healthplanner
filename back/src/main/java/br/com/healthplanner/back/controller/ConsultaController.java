package br.com.healthplanner.back.controller;

import static br.com.healthplanner.back.exception.Validacao.conflito;
import static br.com.healthplanner.back.exception.Validacao.dataValida;
import static br.com.healthplanner.back.exception.Validacao.horaValida;
import static br.com.healthplanner.back.exception.Validacao.invalido;
import static br.com.healthplanner.back.exception.Validacao.naoEncontrado;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Objects;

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
import br.com.healthplanner.back.model.Medico;
import br.com.healthplanner.back.model.Paciente;
import br.com.healthplanner.back.model.Usuario;
import br.com.healthplanner.back.repository.ConsultaRepository;
import br.com.healthplanner.back.repository.MedicoRepository;
import br.com.healthplanner.back.repository.PacienteRepository;

@RestController
@RequestMapping("/consultas")
public class ConsultaController {

    private final ConsultaRepository consultas;
    private final MedicoRepository medicos;
    private final PacienteRepository pacientes;
    private final Acesso acesso;

    public ConsultaController(ConsultaRepository consultas, MedicoRepository medicos, PacienteRepository pacientes,
            Acesso acesso) {
        this.consultas = consultas;
        this.medicos = medicos;
        this.pacientes = pacientes;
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
        validar(consulta, null);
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
        validar(consulta, atual);
        return consultas.save(consulta);
    }

    // Cancelar não apaga: a consulta continua no histórico de médico e paciente.
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> excluir(@PathVariable Long id) {
        Consulta consulta = consultas.findById(id).orElseThrow(() -> naoEncontrado("Consulta não encontrada."));
        if (!Consulta.CANCELADA.equals(consulta.getStatus())) {
            LocalDateTime quando = LocalDate.parse(consulta.getData()).atTime(LocalTime.parse(consulta.getHora()));
            if (!quando.isAfter(LocalDateTime.now())) {
                throw invalido("Consultas que já aconteceram não podem ser canceladas.");
            }
            consulta.setStatus(Consulta.CANCELADA);
            consultas.save(consulta);
        }
        return ResponseEntity.noContent().build();
    }

    private void validar(Consulta consulta, Consulta atual) {
        if (consulta.getMedicoId() == null || consulta.getPacienteId() == null) {
            throw invalido("Selecione médico e paciente.");
        }
        Medico medico = medicos.findById(consulta.getMedicoId())
                .orElseThrow(() -> invalido("Médico não encontrado."));
        Paciente paciente = pacientes.findById(consulta.getPacienteId())
                .orElseThrow(() -> invalido("Paciente não encontrado."));

        if (!dataValida(consulta.getData()) || !horaValida(consulta.getHora())) {
            throw invalido("Informe data (AAAA-MM-DD) e hora (HH:MM) válidas.");
        }
        // até 7 dias antes
        if (consulta.getLembreteMinutos() != null
                && (consulta.getLembreteMinutos() < 0 || consulta.getLembreteMinutos() > 10080)) {
            throw invalido("Antecedência do lembrete inválida.");
        }

        // Só exige data futura quando a data/hora muda: o app regrava a consulta
        // logo depois de criar, só para guardar o ID do lembrete.
        boolean mudouHorario = atual == null
                || !Objects.equals(atual.getData(), consulta.getData())
                || !Objects.equals(atual.getHora(), consulta.getHora());
        LocalDateTime quando = LocalDate.parse(consulta.getData()).atTime(LocalTime.parse(consulta.getHora()));
        if (mudouHorario && !quando.isAfter(LocalDateTime.now())) {
            throw invalido("A consulta deve ser agendada para uma data e hora futuras.");
        }
        // mesmo limite do calendário do app (DIAS_AGENDAMENTO em front/src/utils/datas.js)
        if (mudouHorario && quando.toLocalDate().isAfter(LocalDate.now().plusYears(1))) {
            throw invalido("A consulta pode ser agendada com no máximo 1 ano de antecedência.");
        }

        boolean medicoOcupado = consultas
                .findByMedicoIdAndDataAndHoraAndStatusNot(medico.getId(), consulta.getData(), consulta.getHora(),
                        Consulta.CANCELADA)
                .stream().anyMatch(c -> !c.getId().equals(consulta.getId()));
        if (medicoOcupado) {
            throw conflito(medico.getNome() + " já tem consulta em " + consulta.getData() + " às "
                    + consulta.getHora() + ".");
        }
        boolean pacienteOcupado = consultas
                .findByPacienteIdAndDataAndHoraAndStatusNot(paciente.getId(), consulta.getData(), consulta.getHora(),
                        Consulta.CANCELADA)
                .stream().anyMatch(c -> !c.getId().equals(consulta.getId()));
        if (pacienteOcupado) {
            throw conflito(paciente.getNome() + " já tem consulta em " + consulta.getData() + " às "
                    + consulta.getHora() + ".");
        }

        // Os nomes vêm do cadastro, não do corpo da requisição
        consulta.setMedicoNome(medico.getNome());
        consulta.setPacienteNome(paciente.getNome());

        // Valor: o do médico ao marcar. Ao editar sem trocar de médico, mantém o combinado.
        boolean mantemValor = atual != null && atual.getMedicoId().equals(consulta.getMedicoId())
                && atual.getValor() != null;
        consulta.setValor(mantemValor ? atual.getValor() : medico.getValorConsulta());
    }
}
