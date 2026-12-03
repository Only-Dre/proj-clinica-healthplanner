package br.com.healthplanner.back.controller;

import static br.com.healthplanner.back.exception.Validacao.conflito;
import static br.com.healthplanner.back.exception.Validacao.horaValida;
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
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import br.com.healthplanner.back.model.Horario;
import br.com.healthplanner.back.repository.HorarioRepository;
import br.com.healthplanner.back.repository.MedicoRepository;

// Mesmas regras de front/src/utils/horarios.js, repetidas aqui porque o app
// não é o único que pode chamar a API.
@RestController
@RequestMapping("/horarios")
public class HorarioController {

    static final List<String> DIAS = List.of("Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira",
            "Sexta-feira", "Sábado", "Domingo");

    private final HorarioRepository horarios;
    private final MedicoRepository medicos;

    public HorarioController(HorarioRepository horarios, MedicoRepository medicos) {
        this.horarios = horarios;
        this.medicos = medicos;
    }

    @GetMapping
    public List<Horario> listar() {
        return horarios.findAllByOrderByMedicoIdAscIdAsc();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Horario criar(@RequestBody Horario horario) {
        horario.setId(null);
        validar(horario);
        return horarios.save(horario);
    }

    @PutMapping("/{id}")
    public Horario atualizar(@PathVariable Long id, @RequestBody Horario horario) {
        if (!horarios.existsById(id)) throw naoEncontrado("Horário não encontrado.");
        horario.setId(id);
        validar(horario);
        return horarios.save(horario);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> excluir(@PathVariable Long id) {
        if (!horarios.existsById(id)) throw naoEncontrado("Horário não encontrado.");
        horarios.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    private void validar(Horario horario) {
        if (horario.getMedicoId() == null) throw invalido("Escolha o médico.");
        if (!medicos.existsById(horario.getMedicoId())) throw invalido("Médico não encontrado.");
        if (!DIAS.contains(horario.getDiaSemana())) throw invalido("Dia da semana inválido.");
        if (!horaValida(horario.getHoraInicio()) || !horaValida(horario.getHoraFim())) {
            throw invalido("Informe início e fim no formato HH:MM (ex.: 08:00).");
        }
        if (horario.getHoraFim().compareTo(horario.getHoraInicio()) <= 0) {
            throw invalido("O fim precisa ser depois do início.");
        }

        // HH:MM com zero à esquerda: comparar texto é comparar horário
        horarios.findByMedicoIdAndDiaSemana(horario.getMedicoId(), horario.getDiaSemana()).stream()
                .filter(h -> !h.getId().equals(horario.getId()))
                .filter(h -> horario.getHoraInicio().compareTo(h.getHoraFim()) < 0
                        && h.getHoraInicio().compareTo(horario.getHoraFim()) < 0)
                .findFirst()
                .ifPresent(h -> {
                    throw conflito("Conflita com " + h.getDiaSemana() + ", " + h.getHoraInicio() + "–"
                            + h.getHoraFim() + ".");
                });
    }
}
