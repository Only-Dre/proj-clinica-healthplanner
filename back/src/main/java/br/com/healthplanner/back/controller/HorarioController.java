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

import br.com.healthplanner.back.auth.config.Acesso;
import br.com.healthplanner.back.model.Horario;
import br.com.healthplanner.back.model.Usuario;
import br.com.healthplanner.back.repository.HorarioRepository;
import br.com.healthplanner.back.repository.MedicoRepository;
import br.com.healthplanner.back.service.AgendaService;

// Mesmas regras de front/src/utils/horarios.js, repetidas aqui porque o app
// não é o único que pode chamar a API.
// A recepção mexe em qualquer horário; o médico, só nos dele. Toda mudança
// recalcula as consultas futuras que ficaram fora do atendimento (a remarcar).
@RestController
@RequestMapping("/horarios")
public class HorarioController {

    private final HorarioRepository horarios;
    private final MedicoRepository medicos;
    private final AgendaService agenda;
    private final Acesso acesso;

    public HorarioController(HorarioRepository horarios, MedicoRepository medicos, AgendaService agenda,
            Acesso acesso) {
        this.horarios = horarios;
        this.medicos = medicos;
        this.agenda = agenda;
        this.acesso = acesso;
    }

    @GetMapping
    public List<Horario> listar() {
        return horarios.findAllByOrderByMedicoIdAscIdAsc();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Horario criar(@RequestBody Horario horario) {
        exigirDono(horario.getMedicoId());
        horario.setId(null);
        validar(horario);
        Horario salvo = horarios.save(horario);
        agenda.recalcularRemarcacoes(salvo.getMedicoId());
        return salvo;
    }

    @PutMapping("/{id}")
    public Horario atualizar(@PathVariable Long id, @RequestBody Horario horario) {
        Horario atual = horarios.findById(id).orElseThrow(() -> naoEncontrado("Horário não encontrado."));
        exigirDono(atual.getMedicoId());
        exigirDono(horario.getMedicoId());
        horario.setId(id);
        validar(horario);
        Horario salvo = horarios.save(horario);
        agenda.recalcularRemarcacoes(salvo.getMedicoId());
        if (!atual.getMedicoId().equals(salvo.getMedicoId())) agenda.recalcularRemarcacoes(atual.getMedicoId());
        return salvo;
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> excluir(@PathVariable Long id) {
        Horario atual = horarios.findById(id).orElseThrow(() -> naoEncontrado("Horário não encontrado."));
        exigirDono(atual.getMedicoId());
        horarios.deleteById(id);
        agenda.recalcularRemarcacoes(atual.getMedicoId());
        return ResponseEntity.noContent().build();
    }

    // Médico só altera os próprios horários
    private void exigirDono(Long medicoId) {
        Usuario usuario = acesso.atual();
        if (usuario.temPerfil(Acesso.MEDICO) && (medicoId == null || !medicoId.equals(usuario.getMedicoId()))) {
            throw Acesso.proibido();
        }
    }

    private void validar(Horario horario) {
        if (horario.getMedicoId() == null) throw invalido("Escolha o médico.");
        if (!medicos.existsById(horario.getMedicoId())) throw invalido("Médico não encontrado.");
        if (!AgendaService.DIAS.contains(horario.getDiaSemana())) throw invalido("Dia da semana inválido.");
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
