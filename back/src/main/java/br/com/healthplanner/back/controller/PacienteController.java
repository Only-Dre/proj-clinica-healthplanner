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

import br.com.healthplanner.back.auth.config.Acesso;
import br.com.healthplanner.back.model.Consulta;
import br.com.healthplanner.back.model.Paciente;
import br.com.healthplanner.back.model.Usuario;
import br.com.healthplanner.back.repository.ConsultaRepository;
import br.com.healthplanner.back.repository.PacienteRepository;

@RestController
@RequestMapping("/pacientes")
public class PacienteController {

    private final PacienteRepository pacientes;
    private final ConsultaRepository consultas;
    private final Acesso acesso;

    public PacienteController(PacienteRepository pacientes, ConsultaRepository consultas, Acesso acesso) {
        this.pacientes = pacientes;
        this.consultas = consultas;
        this.acesso = acesso;
    }

    // Recepção: todos. Médico: só quem ele atendeu ou vai atender. Paciente: só ele mesmo.
    @GetMapping
    public List<Paciente> listar() {
        Usuario usuario = acesso.atual();
        if (usuario.temPerfil(Acesso.MEDICO)) {
            if (usuario.getMedicoId() == null) return List.of();
            return pacientes.findAllById(consultas.pacientesDoMedico(usuario.getMedicoId())).stream()
                    .sorted((a, b) -> a.getNome().compareToIgnoreCase(b.getNome()))
                    .toList();
        }
        if (usuario.temPerfil(Acesso.PACIENTE)) {
            return usuario.getPacienteId() == null
                    ? List.of()
                    : pacientes.findById(usuario.getPacienteId()).stream().toList();
        }
        return pacientes.findByAtivoTrue(Sort.by("id"));
    }

    @GetMapping("/{id}")
    public Paciente buscar(@PathVariable Long id) {
        Usuario usuario = acesso.atual();
        boolean permitido = usuario.temPerfil(Acesso.RECEPCAO)
                || (usuario.temPerfil(Acesso.PACIENTE) && id.equals(usuario.getPacienteId()))
                || (usuario.temPerfil(Acesso.MEDICO) && usuario.getMedicoId() != null
                        && consultas.existsByMedicoIdAndPacienteId(usuario.getMedicoId(), id));
        if (!permitido) throw Acesso.proibido();
        return pacientes.findById(id).orElseThrow(() -> naoEncontrado("Paciente não encontrado."));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Paciente criar(@RequestBody Paciente paciente) {
        validar(paciente);
        paciente.setId(null);
        paciente.setAtivo(true);
        return pacientes.save(paciente);
    }

    @PutMapping("/{id}")
    public Paciente atualizar(@PathVariable Long id, @RequestBody Paciente paciente) {
        Paciente atual = pacientes.findById(id).orElseThrow(() -> naoEncontrado("Paciente não encontrado."));
        validar(paciente);
        paciente.setId(id);
        if (paciente.getAtivo() == null) paciente.setAtivo(atual.getAtivo());
        return pacientes.save(paciente);
    }

    // Exclusão lógica: o paciente fica inativo (some da lista e não pode ter consulta
    // agendada), mas continua ligado ao histórico das consultas dele.
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> excluir(@PathVariable Long id) {
        Paciente paciente = pacientes.findById(id).filter(Paciente::estaAtivo)
                .orElseThrow(() -> naoEncontrado("Paciente não encontrado."));
        if (consultas.existsByPacienteIdAndDataGreaterThanEqualAndStatusNot(id, LocalDate.now().toString(),
                Consulta.CANCELADA)) {
            throw conflito("Este paciente tem consultas agendadas. Cancele-as antes de excluir o cadastro.");
        }
        paciente.setAtivo(false);
        pacientes.save(paciente);
        return ResponseEntity.noContent().build();
    }

    private void validar(Paciente paciente) {
        if (vazio(paciente.getNome()) || vazio(paciente.getCpf())) {
            throw invalido("Nome e CPF são obrigatórios.");
        }
    }
}
