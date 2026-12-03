package br.com.healthplanner.back.controller;

import static br.com.healthplanner.back.exception.Validacao.conflito;
import static br.com.healthplanner.back.exception.Validacao.invalido;
import static br.com.healthplanner.back.exception.Validacao.naoEncontrado;
import static br.com.healthplanner.back.exception.Validacao.vazio;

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
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import br.com.healthplanner.back.model.Especialidade;
import br.com.healthplanner.back.repository.EspecialidadeRepository;

@RestController
@RequestMapping("/especialidades")
public class EspecialidadeController {

    private final EspecialidadeRepository especialidades;

    public EspecialidadeController(EspecialidadeRepository especialidades) {
        this.especialidades = especialidades;
    }

    @GetMapping
    public List<Especialidade> listar() {
        return especialidades.findAllByOrderByNomeAsc();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Especialidade criar(@RequestBody Especialidade especialidade) {
        especialidade.setId(null);
        validar(especialidade);
        return especialidades.save(especialidade);
    }

    @PutMapping("/{id}")
    public Especialidade atualizar(@PathVariable Long id, @RequestBody Especialidade especialidade) {
        if (!especialidades.existsById(id)) throw naoEncontrado("Especialidade não encontrada.");
        especialidade.setId(id);
        validar(especialidade);
        return especialidades.save(especialidade);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> excluir(@PathVariable Long id) {
        if (!especialidades.existsById(id)) throw naoEncontrado("Especialidade não encontrada.");
        especialidades.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    private void validar(Especialidade especialidade) {
        if (vazio(especialidade.getNome())) throw invalido("Informe o nome da especialidade.");
        especialidade.setNome(especialidade.getNome().trim());
        especialidades.findByNomeIgnoreCase(especialidade.getNome())
                .filter(existente -> !existente.getId().equals(especialidade.getId()))
                .ifPresent(existente -> {
                    throw conflito("A especialidade " + existente.getNome() + " já está cadastrada.");
                });
    }
}
