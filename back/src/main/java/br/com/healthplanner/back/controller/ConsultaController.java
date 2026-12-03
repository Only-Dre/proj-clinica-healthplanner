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
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import br.com.healthplanner.back.model.Consulta;
import br.com.healthplanner.back.model.Medico;
import br.com.healthplanner.back.model.Paciente;
import br.com.healthplanner.back.repository.ConsultaRepository;
import br.com.healthplanner.back.repository.MedicoRepository;
import br.com.healthplanner.back.repository.PacienteRepository;

@RestController
@RequestMapping("/consultas")
public class ConsultaController {

    private final ConsultaRepository consultas;
    private final MedicoRepository medicos;
    private final PacienteRepository pacientes;

    public ConsultaController(ConsultaRepository consultas, MedicoRepository medicos, PacienteRepository pacientes) {
        this.consultas = consultas;
        this.medicos = medicos;
        this.pacientes = pacientes;
    }

    // Sempre em ordem cronológica (o app ainda manda ?_sort=data&_order=asc do json-server; é ignorado)
    @GetMapping
    public List<Consulta> listar() {
        return consultas.findAllByOrderByDataAscHoraAsc();
    }

    @GetMapping("/{id}")
    public Consulta buscar(@PathVariable Long id) {
        return consultas.findById(id).orElseThrow(() -> naoEncontrado("Consulta não encontrada."));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Consulta criar(@RequestBody Consulta consulta) {
        consulta.setId(null);
        validar(consulta, null);
        return consultas.save(consulta);
    }

    @PutMapping("/{id}")
    public Consulta atualizar(@PathVariable Long id, @RequestBody Consulta consulta) {
        Consulta atual = consultas.findById(id).orElseThrow(() -> naoEncontrado("Consulta não encontrada."));
        consulta.setId(id);
        validar(consulta, atual);
        return consultas.save(consulta);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> excluir(@PathVariable Long id) {
        if (!consultas.existsById(id)) throw naoEncontrado("Consulta não encontrada.");
        consultas.deleteById(id);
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
                .findByMedicoIdAndDataAndHora(medico.getId(), consulta.getData(), consulta.getHora()).stream()
                .anyMatch(c -> !c.getId().equals(consulta.getId()));
        if (medicoOcupado) {
            throw conflito(medico.getNome() + " já tem consulta em " + consulta.getData() + " às "
                    + consulta.getHora() + ".");
        }
        boolean pacienteOcupado = consultas
                .findByPacienteIdAndDataAndHora(paciente.getId(), consulta.getData(), consulta.getHora()).stream()
                .anyMatch(c -> !c.getId().equals(consulta.getId()));
        if (pacienteOcupado) {
            throw conflito(paciente.getNome() + " já tem consulta em " + consulta.getData() + " às "
                    + consulta.getHora() + ".");
        }

        // Os nomes vêm do cadastro, não do corpo da requisição
        consulta.setMedicoNome(medico.getNome());
        consulta.setPacienteNome(paciente.getNome());
    }
}
