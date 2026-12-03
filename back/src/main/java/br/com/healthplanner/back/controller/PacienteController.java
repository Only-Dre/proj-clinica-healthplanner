package br.com.healthplanner.back.controller;

import static br.com.healthplanner.back.exception.Validacao.conflito;
import static br.com.healthplanner.back.exception.Validacao.invalido;
import static br.com.healthplanner.back.exception.Validacao.naoEncontrado;
import static br.com.healthplanner.back.exception.Validacao.vazio;

import java.time.LocalDate;
import java.util.List;

import org.springframework.data.domain.Sort;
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

import br.com.healthplanner.back.model.Paciente;
import br.com.healthplanner.back.repository.ConsultaRepository;
import br.com.healthplanner.back.repository.PacienteRepository;

@RestController
@RequestMapping("/pacientes")
public class PacienteController {

    private final PacienteRepository pacientes;
    private final ConsultaRepository consultas;

    public PacienteController(PacienteRepository pacientes, ConsultaRepository consultas) {
        this.pacientes = pacientes;
        this.consultas = consultas;
    }

    @GetMapping
    public List<Paciente> listar() {
        return pacientes.findAll(Sort.by("id"));
    }

    @GetMapping("/{id}")
    public Paciente buscar(@PathVariable Long id) {
        return pacientes.findById(id).orElseThrow(() -> naoEncontrado("Paciente não encontrado."));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Paciente criar(@RequestBody Paciente paciente) {
        validar(paciente);
        paciente.setId(null);
        return pacientes.save(paciente);
    }

    @PutMapping("/{id}")
    public Paciente atualizar(@PathVariable Long id, @RequestBody Paciente paciente) {
        if (!pacientes.existsById(id)) throw naoEncontrado("Paciente não encontrado.");
        validar(paciente);
        paciente.setId(id);
        return pacientes.save(paciente);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> excluir(@PathVariable Long id) {
        if (!pacientes.existsById(id)) throw naoEncontrado("Paciente não encontrado.");
        if (consultas.existsByPacienteIdAndDataGreaterThanEqual(id, LocalDate.now().toString())) {
            throw conflito("Este paciente tem consultas agendadas. Cancele-as antes de excluir o cadastro.");
        }
        pacientes.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    private void validar(Paciente paciente) {
        if (vazio(paciente.getNome()) || vazio(paciente.getCpf())) {
            throw invalido("Nome e CPF são obrigatórios.");
        }
    }
}
