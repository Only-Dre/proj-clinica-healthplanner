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

import br.com.healthplanner.back.model.Medico;
import br.com.healthplanner.back.repository.ConsultaRepository;
import br.com.healthplanner.back.repository.HorarioRepository;
import br.com.healthplanner.back.repository.MedicoRepository;

@RestController
@RequestMapping("/medicos")
public class MedicoController {

    private final MedicoRepository medicos;
    private final HorarioRepository horarios;
    private final ConsultaRepository consultas;

    public MedicoController(MedicoRepository medicos, HorarioRepository horarios, ConsultaRepository consultas) {
        this.medicos = medicos;
        this.horarios = horarios;
        this.consultas = consultas;
    }

    @GetMapping
    public List<Medico> listar() {
        return medicos.findAll(Sort.by("id"));
    }

    @GetMapping("/{id}")
    public Medico buscar(@PathVariable Long id) {
        return medicos.findById(id).orElseThrow(() -> naoEncontrado("Médico não encontrado."));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Medico criar(@RequestBody Medico medico) {
        validar(medico);
        medico.setId(null); // o id é sempre gerado pelo banco
        return medicos.save(medico);
    }

    @PutMapping("/{id}")
    public Medico atualizar(@PathVariable Long id, @RequestBody Medico medico) {
        if (!medicos.existsById(id)) throw naoEncontrado("Médico não encontrado.");
        validar(medico);
        medico.setId(id);
        return medicos.save(medico);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> excluir(@PathVariable Long id) {
        if (!medicos.existsById(id)) throw naoEncontrado("Médico não encontrado.");
        if (consultas.existsByMedicoIdAndDataGreaterThanEqual(id, LocalDate.now().toString())) {
            throw conflito("Este médico tem consultas agendadas. Cancele-as antes de excluir o cadastro.");
        }
        horarios.deleteByMedicoId(id);
        medicos.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    private void validar(Medico medico) {
        if (vazio(medico.getNome()) || vazio(medico.getEspecialidade())) {
            throw invalido("Nome e especialidade são obrigatórios.");
        }
    }
}
