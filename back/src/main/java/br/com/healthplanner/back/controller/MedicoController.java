package br.com.healthplanner.back.controller;

import static br.com.healthplanner.back.exception.Validacao.conflito;
import static br.com.healthplanner.back.exception.Validacao.dataValida;
import static br.com.healthplanner.back.exception.Validacao.invalido;
import static br.com.healthplanner.back.exception.Validacao.naoEncontrado;
import static br.com.healthplanner.back.exception.Validacao.vazio;

import java.math.BigDecimal;
import java.math.RoundingMode;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import br.com.healthplanner.back.auth.config.Acesso;
import br.com.healthplanner.back.model.Consulta;
import br.com.healthplanner.back.model.Medico;
import br.com.healthplanner.back.model.Usuario;
import br.com.healthplanner.back.repository.ConsultaRepository;
import br.com.healthplanner.back.repository.HorarioRepository;
import br.com.healthplanner.back.repository.MedicoRepository;
import br.com.healthplanner.back.service.AgendaService;

@RestController
@RequestMapping("/medicos")
public class MedicoController {

    private static final BigDecimal VALOR_MAXIMO = new BigDecimal("100000");

    private final MedicoRepository medicos;
    private final HorarioRepository horarios;
    private final ConsultaRepository consultas;
    private final Acesso acesso;
    private final AgendaService agenda;

    public MedicoController(MedicoRepository medicos, HorarioRepository horarios, ConsultaRepository consultas,
            Acesso acesso, AgendaService agenda) {
        this.agenda = agenda;
        this.medicos = medicos;
        this.horarios = horarios;
        this.consultas = consultas;
        this.acesso = acesso;
    }

    // Todos os perfis leem: o paciente vê nome, especialidade e valor de quem o atende
    @GetMapping
    public List<Medico> listar() {
        return medicos.findByAtivoTrue(Sort.by("id"));
    }

    @GetMapping("/{id}")
    public Medico buscar(@PathVariable Long id) {
        return medicos.findById(id).orElseThrow(() -> naoEncontrado("Médico não encontrado."));
    }

    // Horas já ocupadas do médico num dia, para o paciente escolher um horário livre
    // ao pedir consulta. Só as horas: não mostra de quem são as consultas.
    @GetMapping("/{id}/horarios-ocupados")
    public List<String> horariosOcupados(@PathVariable Long id, @RequestParam String data) {
        if (!medicos.existsById(id)) throw naoEncontrado("Médico não encontrado.");
        if (!dataValida(data)) throw invalido("Informe a data no formato AAAA-MM-DD.");
        return agenda.horasOcupadas(id, data);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Medico criar(@RequestBody Medico medico) {
        validar(medico);
        medico.setId(null); // o id é sempre gerado pelo banco
        medico.setAtivo(true);
        return medicos.save(medico);
    }

    @PutMapping("/{id}")
    public Medico atualizar(@PathVariable Long id, @RequestBody Medico medico) {
        Medico atual = medicos.findById(id).orElseThrow(() -> naoEncontrado("Médico não encontrado."));
        validar(medico);
        medico.setId(id);
        // O formulário da recepção não edita o preço: sem valor no corpo, mantém o atual
        if (medico.getValorConsulta() == null) medico.setValorConsulta(atual.getValorConsulta());
        if (medico.getAtivo() == null) medico.setAtivo(atual.getAtivo());
        return medicos.save(medico);
    }

    // O próprio médico (ou a recepção) define o preço da consulta.
    @PutMapping("/{id}/valor-consulta")
    public Medico definirValor(@PathVariable Long id, @RequestBody Medico corpo) {
        Medico medico = medicos.findById(id).orElseThrow(() -> naoEncontrado("Médico não encontrado."));
        Usuario usuario = acesso.atual();
        if (usuario.temPerfil(Acesso.MEDICO) && !id.equals(usuario.getMedicoId())) {
            throw Acesso.proibido();
        }
        BigDecimal valor = corpo.getValorConsulta();
        if (valor == null || valor.signum() <= 0 || valor.compareTo(VALOR_MAXIMO) > 0) {
            throw invalido("Informe um valor maior que zero e até R$ 100.000,00.");
        }
        medico.setValorConsulta(valor.setScale(2, RoundingMode.HALF_UP));
        return medicos.save(medico);
    }

    // Exclusão lógica: o médico fica inativo (some da lista e não recebe consultas),
    // mas continua ligado ao histórico das consultas dele.
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> excluir(@PathVariable Long id) {
        Medico medico = medicos.findById(id).filter(Medico::estaAtivo)
                .orElseThrow(() -> naoEncontrado("Médico não encontrado."));
        if (consultas.existsByMedicoIdAndDataGreaterThanEqualAndStatusNot(id, LocalDate.now().toString(),
                Consulta.CANCELADA)) {
            throw conflito("Este médico tem consultas agendadas. Cancele-as antes de excluir o cadastro.");
        }
        horarios.deleteByMedicoId(id);
        medico.setAtivo(false);
        medicos.save(medico);
        return ResponseEntity.noContent().build();
    }

    private void validar(Medico medico) {
        if (vazio(medico.getNome()) || vazio(medico.getEspecialidade())) {
            throw invalido("Nome e especialidade são obrigatórios.");
        }
    }
}
